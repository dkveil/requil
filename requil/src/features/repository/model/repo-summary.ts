import type { RepoInfo } from '@core/model';

export type RepoItemState = { isDisabled: boolean; hint: string };

export type RepoItemStates = { check: RepoItemState; pull: RepoItemState; commit: RepoItemState; push: RepoItemState };

const DETACHED_LABEL = 'detached HEAD';
const NO_UPSTREAM_HINT = 'The branch has no upstream branch';

export const countLabel = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const repoStatusLine = (info: RepoInfo) =>
  [info.branch ?? DETACHED_LABEL, `${info.changedTotal} changed`, `${info.behind} to pull`, `${info.ahead} to push`].join(' · ');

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
