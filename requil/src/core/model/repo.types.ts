import type { RegistryEntry } from './api.types';

export const REPO_CHANGE_STATUSES = ['added', 'modified', 'deleted', 'renamed', 'untracked', 'conflict'] as const;

export type RepoChangeStatus = (typeof REPO_CHANGE_STATUSES)[number];

export type RepoChange = { path: string; status: RepoChangeStatus };

export type RepoCommit = { hash: string; subject: string; date: string };

export type RepoInfo = {
  isRepo: true;
  branch: string | null;
  upstream: string | null;
  remoteUrl: string | null;
  ahead: number;
  behind: number;
  changed: RepoChange[];
  changedTotal: number;
  lastCommit: RepoCommit | null;
  fetchError?: string;
};

export type RepoStatus = { isRepo: false } | RepoInfo;

export type RepoCommitInput = { message: string };

export type CreatedFromRepository = { projects: RegistryEntry[]; errors: string[] };
