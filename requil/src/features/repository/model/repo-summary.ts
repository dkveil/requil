import type { RepoInfo } from '@core/model';

export type RepoItemState = { isDisabled: boolean; hint: string };

export type RepoAction = 'check' | 'pull' | 'commit' | 'push';

export type RepoItemStates = Record<RepoAction, RepoItemState>;

export type RepoStatePart = { key: string; text: string; title: string };

export type RepoDetail = { text: string; isError: boolean };

export const REPO_ACTIONS: readonly RepoAction[] = ['check', 'pull', 'commit', 'push'];

const DETACHED_LABEL = 'detached HEAD';
const NO_UPSTREAM_HINT = 'The branch has no upstream branch';

export const countLabel = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const repoBranchLabel = (info: RepoInfo) => info.branch ?? DETACHED_LABEL;

export const repoStateParts = (info: RepoInfo): RepoStatePart[] => {
  const parts: RepoStatePart[] = [
    ...(info.changedTotal > 0
      ? [{ key: 'changed', text: `${info.changedTotal} changed`, title: `${countLabel(info.changedTotal, 'changed file', 'changed files')}, not committed` }]
      : []),
    ...(info.behind > 0 ? [{ key: 'behind', text: `↓${info.behind}`, title: `${countLabel(info.behind, 'commit', 'commits')} to pull` }] : []),
    ...(info.ahead > 0 ? [{ key: 'ahead', text: `↑${info.ahead}`, title: `${countLabel(info.ahead, 'commit', 'commits')} to push` }] : []),
  ];
  return parts.length ? parts : [{ key: 'clean', text: 'clean', title: 'No changes, nothing to pull or push' }];
};

export const repoDetail = (info: RepoInfo): RepoDetail | null => {
  if (info.fetchError) return { text: info.fetchError, isError: true };
  if (!info.remoteUrl && !info.upstream) return { text: 'Local repository with no remote', isError: false };
  if (!info.upstream) return { text: NO_UPSTREAM_HINT, isError: false };
  if (info.behind && info.ahead) return { text: 'Pull before pushing', isError: false };
  return null;
};

const enabled = (hint: string): RepoItemState => ({ isDisabled: false, hint });

const disabled = (hint: string): RepoItemState => ({ isDisabled: true, hint });

const checkState = (info: RepoInfo) => {
  if (!info.remoteUrl && !info.upstream) return disabled('The repository has no remote');
  return enabled(info.upstream ? `Fetch ${info.upstream} without changing files` : 'Fetch from the remote without changing files');
};

const pullState = (info: RepoInfo) => {
  if (!info.upstream) return disabled(NO_UPSTREAM_HINT);
  if (!info.behind) return disabled('Nothing to pull');
  return enabled(`${countLabel(info.behind, 'new commit', 'new commits')} from ${info.upstream}, fast-forward only`);
};

const commitState = (info: RepoInfo) => {
  if (!info.changedTotal) return disabled('No changes in the project directory');
  return enabled(`${countLabel(info.changedTotal, 'changed file', 'changed files')} in the project directory`);
};

const pushState = (info: RepoInfo) => {
  if (!info.upstream) return disabled(NO_UPSTREAM_HINT);
  if (info.behind) return disabled(`Pull first: ${countLabel(info.behind, 'new commit', 'new commits')} on the remote`);
  if (!info.ahead) return disabled('Nothing to push');
  return enabled(`${countLabel(info.ahead, 'commit', 'commits')} to ${info.upstream}`);
};

export const repoItemStates = (info: RepoInfo): RepoItemStates => ({
  check: checkState(info),
  pull: pullState(info),
  commit: commitState(info),
  push: pushState(info),
});
