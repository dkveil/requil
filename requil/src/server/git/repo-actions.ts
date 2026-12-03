import type { RepoInfo, RepoStatus } from '../../core/model/repo.types';
import { gitMessage } from './git-message';
import { FETCH_TIMEOUT_MS, NETWORK_TIMEOUT_MS, NON_INTERACTIVE_ARGS } from './git-network';
import { locateRepo, type RepoLocation } from './repo-location';
import { withRepoLock } from './repo-lock';
import { readRepoStatus } from './repo-status';
import { runGit } from './run-git';

export type RepoActionResult = { status: RepoInfo; error: null } | { status: null; error: string; code: 400 | 409 };

const NOT_A_REPO = 'the project is not in a git repository';
const NO_CHANGES_CODE = 0;

const failure = (code: 400 | 409, error: string): RepoActionResult => ({ status: null, error, code });

const success = async (location: RepoLocation): Promise<RepoActionResult> => ({ status: await readRepoStatus(location), error: null });

const inRepo = async (projectDir: string, run: (location: RepoLocation) => Promise<RepoActionResult>): Promise<RepoActionResult> => {
  const location = await locateRepo(projectDir);
  if (!location) return failure(409, NOT_A_REPO);
  return withRepoLock(location.root, () => run(location));
};

const fetchFailure = async (dir: string) => {
  const remotes = await runGit(dir, ['remote']);
  if (remotes.code === 0 && !remotes.out.trim()) return 'the repository has no remote';
  const fetched = await runGit(dir, [...NON_INTERACTIVE_ARGS, 'fetch', '--quiet'], { timeoutMs: FETCH_TIMEOUT_MS });
  return fetched.code === 0 ? null : gitMessage(fetched, 'git fetch failed');
};

export const fetchRepo = async (projectDir: string): Promise<RepoStatus> => {
  const location = await locateRepo(projectDir);
  if (!location) return { isRepo: false };
  return withRepoLock(location.root, async () => {
    const fetchError = await fetchFailure(location.dir);
    const status = await readRepoStatus(location);
    return fetchError ? { ...status, fetchError } : status;
  });
};

export const commitProject = async (projectDir: string, message: string): Promise<RepoActionResult> => {
  const text = message.trim();
  if (!text) return failure(400, 'a commit message is required');
  return inRepo(projectDir, async (location) => {
    const staged = await runGit(location.dir, ['add', '-A', '--', '.']);
    if (staged.code !== 0) return failure(409, gitMessage(staged, 'git add failed'));
    const pending = await runGit(location.dir, ['diff', '--cached', '--quiet', '--', '.']);
    if (pending.code === NO_CHANGES_CODE) return failure(409, 'nothing to commit: the project directory has no changes');
    const committed = await runGit(location.dir, ['commit', '--quiet', '-m', text, '--', '.']);
    if (committed.code !== 0) return failure(409, gitMessage(committed, 'git commit failed'));
    return success(location);
  });
};

export const pullRepo = (projectDir: string): Promise<RepoActionResult> =>
  inRepo(projectDir, async (location) => {
    const pulled = await runGit(location.dir, [...NON_INTERACTIVE_ARGS, 'pull', '--ff-only', '--quiet'], { timeoutMs: NETWORK_TIMEOUT_MS });
    if (pulled.code !== 0) return failure(409, gitMessage(pulled, 'git pull failed'));
    return success(location);
  });

export const pushRepo = (projectDir: string): Promise<RepoActionResult> =>
  inRepo(projectDir, async (location) => {
    const before = await readRepoStatus(location);
    if (!before.branch) return failure(409, 'the repository is not on a branch');
    if (!before.upstream) return failure(409, `the branch "${before.branch}" has no upstream; push it once from a terminal with "git push -u"`);
    const pushed = await runGit(location.dir, [...NON_INTERACTIVE_ARGS, 'push', '--quiet'], { timeoutMs: NETWORK_TIMEOUT_MS });
    if (pushed.code !== 0) return failure(409, gitMessage(pushed, 'git push failed'));
    return success(location);
  });
