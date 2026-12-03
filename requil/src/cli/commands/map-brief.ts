import { buildMapBrief, mappingCommands, type RepoBriefEntry } from '@core/mapping';
import { loadProject } from '@server/project-fs';
import { resolveToolRoot } from '@server/registry';
import { readRepoChanges, resolveCommit, resolveRepos, type ResolvedRepo } from '@server/repos';

import type { ParsedArgs } from '../parse-args';
import { readRepoFlag, relativeFrom, slashPath } from './repo-selection';

const USAGE = 'Usage: map-brief <project dir> [--repo <id>] [--since <rev>]';

const fail = (message: string) => {
  console.error(message);
  return 1;
};

const sinceError = async (since: string | true | undefined, selected: ResolvedRepo[]) => {
  if (since == null) return null;
  if (since === true) return '--since needs a revision (a commit hash, tag or branch).';
  const [only] = selected;
  if (selected.length !== 1 || !only) return '--since needs --repo when the project tracks several repositories.';
  if (!only.available || !only.path) return null;
  return (await resolveCommit(only.path, since)) ? null : `--since ${since} is not a commit in ${only.path}.`;
};

const briefEntry = async (entry: ResolvedRepo, selected: boolean, since: string | null): Promise<RepoBriefEntry> => {
  if (!selected || !entry.available || !entry.path) return { ...entry, changes: null };
  const changes = await readRepoChanges({ path: entry.path, branch: entry.branch, mapped: entry.repo.mapped ?? null, since });
  return { ...entry, changes };
};

export const runMapBrief = async (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error(USAGE);
  const bundle = loadProject(dir);
  const { repos } = resolveRepos(bundle);
  const flag = readRepoFlag(parsed, repos);
  if (flag.error != null) return fail(flag.error);
  const selected = flag.repo ? [flag.repo] : repos;
  const since = parsed.flags.since;
  const error = await sinceError(since, selected);
  if (error != null) return fail(error);
  const ids = selected.map((entry) => entry.repo.id);
  const entries = await Promise.all(repos.map((entry) => briefEntry(entry, ids.includes(entry.repo.id), typeof since === 'string' ? since : null)));
  const [onlyId] = ids;
  const commands = mappingCommands(relativeFrom(process.cwd(), resolveToolRoot()), slashPath(dir), ids.length === 1 && onlyId ? onlyId : null);
  console.log(buildMapBrief({ bundle, repos: entries, selected: ids, commands }).trimEnd());
  return 0;
};
