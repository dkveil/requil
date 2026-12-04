import { mkdirSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { cliBundlePath, cliCacheDir, cliCacheKey, loadCachedMain } from '../../bin/cli-cache.mjs';

const check = (label, ok, detail = '') => ({ label, ok, detail });

const entrySource = (code) => `export const main = async () => ${code};\n`;

const writeTool = (root) => {
  mkdirSync(join(root, 'src', 'cli'), { recursive: true });
  mkdirSync(join(root, 'bin'), { recursive: true });
  writeFileSync(join(root, 'src', 'cli', 'main.ts'), entrySource(1));
  writeFileSync(join(root, 'bin', 'requil.mjs'), 'export {};\n');
  writeFileSync(join(root, 'package.json'), '{ "type": "module" }\n');
};

const bundles = (root) => {
  try {
    return readdirSync(cliCacheDir(root)).filter((name) => name.endsWith('.mjs'));
  } catch {
    return [];
  }
};

export const cacheChecks = async (root) => {
  const tool = join(root, 'tool');
  writeTool(tool);
  const entry = join(tool, 'src', 'cli', 'main.ts');
  const original = cliCacheKey(tool);

  writeFileSync(entry, entrySource(2));
  const edited = cliCacheKey(tool);
  writeFileSync(entry, entrySource(1));
  const restored = cliCacheKey(tool);
  const later = new Date(Date.now() + 5000);
  utimesSync(entry, later, later);
  const touched = cliCacheKey(tool);
  writeFileSync(join(tool, 'src', 'cli', 'extra.ts'), 'export const extra = 1;\n');
  const added = cliCacheKey(tool);
  rmSync(join(tool, 'src', 'cli', 'extra.ts'));
  writeFileSync(join(tool, 'bin', 'requil.mjs'), 'export const changed = true;\n');
  const binChanged = cliCacheKey(tool);
  writeFileSync(join(tool, 'bin', 'requil.mjs'), 'export {};\n');
  writeFileSync(join(tool, 'package-lock.json'), '{}\n');
  const lockAdded = cliCacheKey(tool);
  rmSync(join(tool, 'package-lock.json'));

  const firstMain = await loadCachedMain(tool, entry);
  const firstResult = firstMain ? await firstMain() : null;
  const firstBundle = cliBundlePath(tool, cliCacheKey(tool));
  writeFileSync(entry, entrySource(2));
  const secondMain = await loadCachedMain(tool, entry);
  const secondResult = secondMain ? await secondMain() : null;
  const secondBundle = cliBundlePath(tool, cliCacheKey(tool));
  const leftovers = readdirSync(cliCacheDir(tool)).filter((name) => name.endsWith('.tmp'));

  return [
    check('cli cache key: editing a source file changes the key, restoring it brings the key back', edited !== original && restored === original, `${original} ${edited} ${restored}`),
    check('cli cache key: content counts, a touch alone keeps the key', touched === original, `${original} ${touched}`),
    check('cli cache key: a new source file, a changed bin script and a new package-lock.json change the key', added !== original && binChanged !== original && lockAdded !== original, `${added} ${binChanged} ${lockAdded}`),
    check('cli cache: the bundle is rebuilt after a source edit, never served stale', firstResult === 1 && secondResult === 2 && firstBundle !== secondBundle && bundles(tool).length === 2, `${firstResult} ${secondResult} ${bundles(tool).join(',')}`),
    check('cli cache: no temporary files are left behind', leftovers.length === 0, leftovers.join(',')),
  ];
};
