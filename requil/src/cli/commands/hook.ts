import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { buildSyncFolder, buildSyncHook, SYNC_SCRIPT_FILE, type SyncHookFormat, type SyncHookInput } from '@core/mapping';
import { loadProject } from '@server/project-fs';
import { resolveToolRoot } from '@server/registry';
import { resolveRepos } from '@server/repos';

import { flagString, type ParsedArgs } from '../parse-args';
import { knownRepos, readRepoFlag, relativeFrom } from './repo-selection';

const USAGE = 'Usage: hook <project dir> --repo <id> [--format skill|agents] [--out <file> | --out-dir <skill dir>] [--force]';
const FORMATS: SyncHookFormat[] = ['skill', 'agents'];
const DEFAULT_FORMAT: SyncHookFormat = 'skill';
const SCRIPT_MODE = 0o755;

const fail = (message: string) => {
  console.error(message);
  return 1;
};

const readFormat = (flag: string | true | undefined): SyncHookFormat | null => {
  if (flag == null) return DEFAULT_FORMAT;
  return FORMATS.find((format) => format === flag) ?? null;
};

const writeHook = (out: string, text: string, force: boolean) => {
  const target = resolve(out);
  if (existsSync(target) && !force) return fail(`${target} already exists; add --force to overwrite it.`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text, 'utf8');
  console.log(`Wrote ${target}.`);
  return 0;
};

const writeFolder = (outDir: string, input: SyncHookInput, force: boolean) => {
  const root = resolve(outDir);
  const files = Object.entries(buildSyncFolder(input)).map(([name, text]) => ({ name, text, target: join(root, ...name.split('/')) }));
  const existing = files.filter((file) => existsSync(file.target));
  if (existing.length && !force) return fail(`${existing.map((file) => file.target).join(', ')} already ${existing.length === 1 ? 'exists' : 'exist'}; add --force to overwrite.`);
  for (const file of files) {
    mkdirSync(dirname(file.target), { recursive: true });
    writeFileSync(file.target, file.text, 'utf8');
    if (file.name === SYNC_SCRIPT_FILE) chmodSync(file.target, SCRIPT_MODE);
  }
  console.log(`Wrote ${files.map((file) => file.target).join(' and ')}.`);
  console.log(`Commit the folder in the application repository. On a new machine run: sh ${join(root, ...SYNC_SCRIPT_FILE.split('/'))} doctor`);
  return 0;
};

const outputError = (parsed: ParsedArgs, format: SyncHookFormat) => {
  if (parsed.flags.out === true) return '--out needs a file path.';
  if (parsed.flags['out-dir'] === true) return '--out-dir needs a directory, the skill folder to write (for example <app repo>/.claude/skills/requil-sync).';
  if (parsed.flags.out != null && parsed.flags['out-dir'] != null) return 'use either --out <file> (a single text) or --out-dir <skill dir> (the skill folder with its script), not both.';
  if (parsed.flags['out-dir'] != null && format !== 'skill') return '--out-dir writes a skill folder; it works only with --format skill.';
  return null;
};

export const runHook = (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error(USAGE);
  const format = readFormat(parsed.flags.format);
  if (!format) return fail(`--format must be one of: ${FORMATS.join(', ')}.`);
  const error = outputError(parsed, format);
  if (error) return fail(error);
  const bundle = loadProject(dir);
  const { repos } = resolveRepos(bundle);
  if (parsed.flags.repo == null) return fail(`hook needs --repo <id>. ${knownRepos(repos)}`);
  const flag = readRepoFlag(parsed, repos);
  if (flag.error != null || !flag.repo) return fail(flag.error ?? USAGE);
  const { repo, branch, path, available } = flag.repo;
  const appRoot = available && path ? path : null;
  const input: SyncHookInput = {
    format,
    bundle,
    repo,
    branch,
    projectPath: appRoot ? relativeFrom(appRoot, bundle.root) : null,
    toolPath: appRoot ? relativeFrom(appRoot, resolveToolRoot()) : null,
  };
  const force = Boolean(parsed.flags.force);
  const outDir = flagString(parsed, 'out-dir');
  if (outDir) return writeFolder(outDir, input, force);
  const out = flagString(parsed, 'out');
  if (out) return writeHook(out, buildSyncHook(input), force);
  console.log(buildSyncHook(input).trimEnd());
  return 0;
};
