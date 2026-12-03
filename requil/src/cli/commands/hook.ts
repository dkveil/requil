import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { buildSyncHook, type SyncHookFormat } from '@core/mapping';
import { loadProject } from '@server/project-fs';
import { resolveToolRoot } from '@server/registry';
import { resolveRepos } from '@server/repos';

import type { ParsedArgs } from '../parse-args';
import { knownRepos, readRepoFlag, relativeFrom } from './repo-selection';

const USAGE = 'Usage: hook <project dir> --repo <id> [--format skill|agents] [--out <file>] [--force]';
const FORMATS: SyncHookFormat[] = ['skill', 'agents'];
const DEFAULT_FORMAT: SyncHookFormat = 'skill';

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

export const runHook = (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error(USAGE);
  const format = readFormat(parsed.flags.format);
  if (!format) return fail(`--format must be one of: ${FORMATS.join(', ')}.`);
  const bundle = loadProject(dir);
  const { repos } = resolveRepos(bundle);
  if (parsed.flags.repo == null) return fail(`hook needs --repo <id>. ${knownRepos(repos)}`);
  const flag = readRepoFlag(parsed, repos);
  if (flag.error != null || !flag.repo) return fail(flag.error ?? USAGE);
  const { repo, branch, path, available } = flag.repo;
  const appRoot = available && path ? path : null;
  const text = buildSyncHook({
    format,
    bundle,
    repo,
    branch,
    projectPath: appRoot ? relativeFrom(appRoot, bundle.root) : null,
    toolPath: appRoot ? relativeFrom(appRoot, resolveToolRoot()) : null,
  });
  const out = parsed.flags.out;
  if (out === true) return fail('--out needs a file path.');
  if (out) return writeHook(out, text, Boolean(parsed.flags.force));
  console.log(text.trimEnd());
  return 0;
};
