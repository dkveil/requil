import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RepoPathSource } from '@core/mapping';
import { DEFAULT_REPO_BRANCH, type Bundle, type Finding, type TrackedRepo } from '@core/model';

import { readReposLocal } from './repos-local';

export type ResolvedRepo = {
  repo: TrackedRepo;
  branch: string;
  path: string | null;
  pathSource: RepoPathSource | null;
  available: boolean;
};

export type ResolvedRepos = { repos: ResolvedRepo[]; findings: Finding[] };

const isDirectory = (path: string) => existsSync(path) && statSync(path).isDirectory();

const resolveOne = (root: string, repo: TrackedRepo, localPath: string | undefined): ResolvedRepo => {
  const branch = repo.branch || DEFAULT_REPO_BRANCH;
  const declared = localPath ?? repo.path;
  if (!declared) return { repo, branch, path: null, pathSource: null, available: false };
  const path = resolve(root, declared);
  return { repo, branch, path, pathSource: localPath ? 'local-file' : 'project', available: isDirectory(path) };
};

export const resolveRepos = (bundle: Bundle): ResolvedRepos => {
  const repos = bundle.project.repos ?? [];
  const local = readReposLocal(bundle.root, repos);
  return { repos: repos.map((repo) => resolveOne(bundle.root, repo, local.paths[repo.id]?.path)), findings: local.findings };
};
