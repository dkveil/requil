import type { RepoChange, RepoCommit, RepoInfo, RepoStatus } from '../../core/model/repo.types';
import { parsePorcelain } from './parse-porcelain';
import { locateRepo, type RepoLocation } from './repo-location';
import { runGit } from './run-git';

export const MAX_LISTED_CHANGES = 50;

const DEFAULT_REMOTE = 'origin';
const FIELD_SEPARATOR = '\0';

const relativeToProject = (prefix: string, change: RepoChange): RepoChange =>
  change.path.startsWith(prefix) ? { ...change, path: change.path.slice(prefix.length) } : change;

const withoutCredentials = (url: string) => {
  if (!/^https?:\/\//i.test(url)) return url;
  try {
    const parsed = new URL(url);
    parsed.username = '';
    parsed.password = '';
    return parsed.toString();
  } catch (error) {
    return url;
  }
};

const readRemoteName = async (dir: string, branch: string | null) => {
  if (!branch) return DEFAULT_REMOTE;
  const configured = await runGit(dir, ['config', '--get', `branch.${branch}.remote`]);
  return configured.code === 0 && configured.out.trim() ? configured.out.trim() : DEFAULT_REMOTE;
};

const readRemoteUrl = async (dir: string, branch: string | null) => {
  const remote = await readRemoteName(dir, branch);
  if (remote.startsWith('-')) return null;
  const url = await runGit(dir, ['remote', 'get-url', remote]);
  return url.code === 0 && url.out.trim() ? withoutCredentials(url.out.trim()) : null;
};

const readLastCommit = async (dir: string): Promise<RepoCommit | null> => {
  const log = await runGit(dir, ['log', '-1', '--format=%H%x00%s%x00%cI', '--', '.']);
  if (log.code !== 0 || !log.out.trim()) return null;
  const [hash = '', subject = '', date = ''] = log.out.trim().split(FIELD_SEPARATOR);
  return hash ? { hash, subject, date } : null;
};

export const readRepoStatus = async ({ dir, prefix }: RepoLocation): Promise<RepoInfo> => {
  const porcelain = await runGit(dir, ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all', '--', '.']);
  if (porcelain.code !== 0) throw new Error(`git status failed: ${porcelain.err.trim()}`);
  const parsed = parsePorcelain(porcelain.out);
  const [remoteUrl, lastCommit] = await Promise.all([readRemoteUrl(dir, parsed.branch), readLastCommit(dir)]);
  return {
    isRepo: true,
    branch: parsed.branch,
    upstream: parsed.upstream,
    remoteUrl,
    ahead: parsed.ahead,
    behind: parsed.behind,
    changed: parsed.changes.slice(0, MAX_LISTED_CHANGES).map((change) => relativeToProject(prefix, change)),
    changedTotal: parsed.changes.length,
    lastCommit,
  };
};

export const repoStatus = async (projectDir: string): Promise<RepoStatus> => {
  const location = await locateRepo(projectDir);
  return location ? readRepoStatus(location) : { isRepo: false };
};
