import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const KEY_DIRS = ['src', 'bin'];
const KEY_FILES = ['package.json', 'package-lock.json', 'tsconfig.json'];
const KEY_LENGTH = 24;
const STALE_AFTER_MS = 60_000;
const BUNDLE_PATTERN = /^cli-[0-9a-f]+\.mjs(\.\d+\.tmp)?$/;

export const CLI_CACHE_ENV = 'REQUIL_CLI_CACHE';

const listFiles = (dir) => {
  try {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return listFiles(full);
      return entry.isFile() ? [full] : [];
    });
  } catch {
    return [];
  }
};

const readOrNull = (file) => {
  try {
    return readFileSync(file);
  } catch {
    return null;
  }
};

const keyInputs = (toolRoot) =>
  [...KEY_DIRS.flatMap((dir) => listFiles(join(toolRoot, dir))), ...KEY_FILES.map((file) => join(toolRoot, file))]
    .map((file) => ({ file, name: relative(toolRoot, file).split(sep).join('/') }))
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));

export const cliCacheKey = (toolRoot) => {
  const hash = createHash('sha256');
  hash.update(`${toolRoot}\0`);
  for (const { file, name } of keyInputs(toolRoot)) {
    const content = readOrNull(file);
    if (!content) continue;
    hash.update(`${name}\0${content.length}\0`);
    hash.update(content);
  }
  return hash.digest('hex').slice(0, KEY_LENGTH);
};

export const cliCacheDir = (toolRoot) => join(toolRoot, 'node_modules', '.cache', 'requil-cli');

export const cliBundlePath = (toolRoot, key) => join(cliCacheDir(toolRoot), `cli-${key}.mjs`);

const pruneStale = (dir, keep) => {
  const now = Date.now();
  for (const name of readdirSync(dir)) {
    const file = join(dir, name);
    if (file === keep || !BUNDLE_PATTERN.test(name)) continue;
    try {
      if (now - statSync(file).mtimeMs > STALE_AFTER_MS) rmSync(file, { force: true });
    } catch {
      continue;
    }
  }
};

const writeAtomically = (file, code) => {
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, code);
  try {
    renameSync(temp, file);
  } catch (error) {
    rmSync(temp, { force: true });
    if (!existsSync(file)) throw error;
  }
};

const buildBundle = async (toolRoot, entry, key) => {
  const { buildCliBundle } = await import('./build-cli.mjs');
  const code = await buildCliBundle(toolRoot, entry, join(toolRoot, 'src'));
  if (cliCacheKey(toolRoot) !== key) throw new Error('requil: sources changed while the CLI bundle was built');
  const file = cliBundlePath(toolRoot, key);
  const dir = cliCacheDir(toolRoot);
  mkdirSync(dir, { recursive: true });
  writeAtomically(file, code);
  pruneStale(dir, file);
};

export const loadCachedMain = async (toolRoot, entry) => {
  if (process.env[CLI_CACHE_ENV] === 'off') return null;
  const key = cliCacheKey(toolRoot);
  const file = cliBundlePath(toolRoot, key);
  if (!existsSync(file)) {
    try {
      await buildBundle(toolRoot, entry, key);
    } catch {
      return null;
    }
  }
  const loaded = await import(pathToFileURL(file).href);
  return typeof loaded.main === 'function' ? loaded.main : null;
};
