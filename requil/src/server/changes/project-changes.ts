import fs from 'node:fs';
import path from 'node:path';
import type { FileChange } from '@core/index';
import { runGit } from '@server/git';
import { parsePorcelain } from '../git/parse-porcelain';
import { locateRepo } from '../git/repo-location';

export type ProjectChanges = { changes: FileChange[]; source: 'git' | 'files'; since: string; error: null } | { changes: null; error: string };

const DEFAULT_DAYS = 14;
const DAY_MS = 86_400_000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const RECORD_SEPARATOR = '\x1e';
const UNCOMMITTED = 'uncommitted';

const LOG_STATUS: Record<string, string> = { A: 'added', D: 'deleted', M: 'modified', R: 'renamed', C: 'added', T: 'modified' };

const day = (time: number) => new Date(time).toISOString().slice(0, 10);

const toPosix = (file: string) => file.split(path.sep).join('/');

const modifiedDay = (dir: string, file: string) => {
  try {
    return day(fs.statSync(path.join(dir, file)).mtimeMs);
  } catch {
    return day(Date.now());
  }
};

const isCommit = async (dir: string, rev: string) => (await runGit(dir, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`])).code === 0;

const worktreeChanges = async (dir: string, base: string): Promise<FileChange[] | null> => {
  const status = await runGit(dir, ['status', '--porcelain=v2', '-z', '--untracked-files=all', '--', '.']);
  if (status.code !== 0) return null;
  return parsePorcelain(status.out)
    .changes.filter((change) => change.path.startsWith(base))
    .map((change) => {
      const file = change.path.slice(base.length);
      return { file, status: change.status, date: modifiedDay(dir, file), commit: UNCOMMITTED };
    });
};

const parseLog = (out: string): FileChange[] =>
  out.split(RECORD_SEPARATOR).flatMap((record) => {
    const [head = '', ...lines] = record.trim().split(/\r?\n/);
    const [commit = '', date = ''] = head.split('\t');
    if (!commit) return [];
    return lines.flatMap((line) => {
      const [code = '', ...paths] = line.split('\t');
      const file = paths[paths.length - 1];
      return file ? [{ file, status: LOG_STATUS[code.charAt(0)] ?? 'modified', date, commit }] : [];
    });
  });

const committedChanges = async (dir: string, since: string): Promise<FileChange[] | null> => {
  const range = (await isCommit(dir, since)) ? [`${since}..HEAD`] : [`--since=${since}`];
  const log = await runGit(dir, ['log', ...range, '--relative', '--name-status', `--format=${RECORD_SEPARATOR}%h%x09%cs`, '--', '.']);
  return log.code === 0 ? parseLog(log.out) : null;
};

const listFiles = (root: string, relative = ''): string[] =>
  fs.readdirSync(path.join(root, relative), { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.')) return [];
    const child = relative ? path.join(relative, entry.name) : entry.name;
    return entry.isDirectory() ? listFiles(root, child) : [child];
  });

const fileTimeChanges = (dir: string, since: string): ProjectChanges => {
  if (!DATE_PATTERN.test(since)) return { changes: null, error: `--since needs a date (YYYY-MM-DD) outside a git repository, got “${since}”.` };
  const changes = listFiles(dir)
    .map((file) => ({ file: toPosix(file), time: fs.statSync(path.join(dir, file)).mtimeMs }))
    .filter((entry) => day(entry.time) >= since)
    .sort((left, right) => right.time - left.time)
    .map((entry): FileChange => ({ file: entry.file, status: 'modified', date: day(entry.time), commit: null }));
  return { changes, source: 'files', since, error: null };
};

export const readProjectChanges = async (dir: string, since: string | null): Promise<ProjectChanges> => {
  if (!fs.existsSync(dir)) return { changes: null, error: `There is no directory ${dir}.` };
  const fallback = since ?? day(Date.now() - DEFAULT_DAYS * DAY_MS);
  const repo = await locateRepo(dir);
  if (!repo) return fileTimeChanges(dir, fallback);
  const worktree = await worktreeChanges(dir, repo.prefix);
  if (!worktree) return { changes: null, error: 'git could not read the status of the project.' };
  const committed = await committedChanges(dir, fallback);
  if (!committed) return { changes: null, error: `git could not read the history since “${fallback}”.` };
  return { changes: [...worktree, ...committed], source: 'git', since: fallback, error: null };
};
