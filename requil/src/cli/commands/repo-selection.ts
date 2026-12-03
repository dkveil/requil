import { isAbsolute, relative } from 'node:path';
import type { ResolvedRepo } from '@server/repos';

import type { ParsedArgs } from '../parse-args';

export type RepoFlag = { repo: ResolvedRepo | null; error: string | null };

const BACKSLASH_PATTERN = /\\/g;

export const slashPath = (path: string) => path.replace(BACKSLASH_PATTERN, '/');

export const relativeFrom = (from: string, to: string) => {
  const path = relative(from, to);
  if (!path) return '.';
  return slashPath(isAbsolute(path) ? to : path);
};

export const knownRepos = (repos: ResolvedRepo[]) => {
  const ids = repos.map((entry) => entry.repo.id);
  return ids.length ? `Known: ${ids.join(', ')}.` : 'The project tracks no repositories (repos in project.yaml).';
};

export const readRepoFlag = (parsed: ParsedArgs, repos: ResolvedRepo[]): RepoFlag => {
  const flag = parsed.flags.repo;
  if (flag == null) return { repo: null, error: null };
  if (flag === true) return { repo: null, error: `--repo needs a repository id. ${knownRepos(repos)}` };
  const repo = repos.find((entry) => entry.repo.id === flag);
  if (!repo) return { repo: null, error: `There is no tracked repository "${flag}". ${knownRepos(repos)}` };
  return { repo, error: null };
};
