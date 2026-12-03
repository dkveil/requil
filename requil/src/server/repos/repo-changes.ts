import type { ChangedFile, RangeStart, RepoChanges } from '@core/mapping';
import { runGit } from '@server/git';

export const MAX_COMMIT_LINES = 50;
export const MAX_FILE_LINES = 100;
export const RECENT_COMMITS = 20;

const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const GIT_OPTIONS = ['-c', 'core.quotePath=false'];
const LINE_PATTERN = /\r?\n/;

export type ChangesRequest = { path: string; branch: string; mapped: string | null; since: string | null };

const git = (cwd: string, args: string[]) => runGit(cwd, [...GIT_OPTIONS, ...args]);

const lines = (text: string) => text.split(LINE_PATTERN).filter(Boolean);

export const resolveCommit = async (cwd: string, rev: string) => {
  const result = await git(cwd, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  return result.code === 0 ? result.out.trim() || null : null;
};

const resolveTip = async (cwd: string, branch: string) => {
  for (const ref of [branch, `origin/${branch}`]) {
    const hash = await resolveCommit(cwd, ref);
    if (hash) return { hash, ref };
  }
  return null;
};

const countCommits = async (cwd: string, range: string) => {
  const result = await git(cwd, ['rev-list', '--count', range]);
  return result.code === 0 ? Number(result.out.trim()) || 0 : 0;
};

const parseNameStatus = (line: string): ChangedFile => {
  const [status = '', first = '', second] = line.split('\t');
  return { status: status.charAt(0), path: second ? `${first} -> ${second}` : first };
};

const changedFiles = async (cwd: string, base: string, tip: string) => {
  const result = await git(cwd, ['diff', '--name-status', '-M', base, tip]);
  const all = result.code === 0 ? lines(result.out).map(parseNameStatus) : [];
  return { files: all.slice(0, MAX_FILE_LINES), filesTotal: all.length };
};

const logLines = async (cwd: string, args: string[]) => {
  const result = await git(cwd, ['log', '--oneline', '--no-decorate', ...args]);
  return result.code === 0 ? lines(result.out) : [];
};

const emptyChanges = (start: RangeStart, problems: string[]): RepoChanges => ({
  start,
  from: null,
  tip: null,
  tipRef: null,
  commits: [],
  commitsTotal: 0,
  files: [],
  filesTotal: 0,
  problems,
});

const recentChanges = async (cwd: string, tip: { hash: string; ref: string }, problems: string[]): Promise<RepoChanges> => {
  const commits = await logLines(cwd, ['-n', String(RECENT_COMMITS), tip.hash]);
  const base = (await git(cwd, ['rev-list', '-n', '1', '--skip', String(RECENT_COMMITS), tip.hash])).out.trim();
  const files = await changedFiles(cwd, base || EMPTY_TREE, tip.hash);
  return { start: 'recent', from: base || null, tip: tip.hash, tipRef: tip.ref, commits, commitsTotal: commits.length, ...files, problems };
};

const rangeChanges = async (cwd: string, start: RangeStart, from: string, tip: { hash: string; ref: string }, problems: string[]): Promise<RepoChanges> => {
  const range = `${from}..${tip.hash}`;
  const commits = await logLines(cwd, ['-n', String(MAX_COMMIT_LINES), range]);
  const commitsTotal = await countCommits(cwd, range);
  const files = await changedFiles(cwd, from, tip.hash);
  return { start, from, tip: tip.hash, tipRef: tip.ref, commits, commitsTotal, ...files, problems };
};

export const readRepoChanges = async ({ path, branch, mapped, since }: ChangesRequest): Promise<RepoChanges> => {
  const start: RangeStart = since ? 'since' : mapped ? 'mapped' : 'recent';
  const inside = await git(path, ['rev-parse', '--is-inside-work-tree']);
  if (inside.code !== 0) return emptyChanges(start, [`${path} is not a git repository.`]);
  const tip = await resolveTip(path, branch);
  if (!tip) return emptyChanges(start, [`branch ${branch} (or origin/${branch}) does not exist in ${path}.`]);
  const wanted = since ?? mapped;
  if (!wanted) return recentChanges(path, tip, []);
  const from = await resolveCommit(path, wanted);
  if (from) return rangeChanges(path, start, from, tip, []);
  const problem = `${start === 'since' ? '--since' : 'the mapped commit'} ${wanted} is not a commit in this checkout (fetch, or check the hash); showing the latest ${RECENT_COMMITS} commits instead.`;
  return recentChanges(path, tip, [problem]);
};
