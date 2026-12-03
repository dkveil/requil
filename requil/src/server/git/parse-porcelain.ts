import type { RepoChange, RepoChangeStatus } from '../../core/model/repo.types';

export type PorcelainStatus = {
  branch: string | null;
  upstream: string | null;
  ahead: number;
  behind: number;
  changes: RepoChange[];
};

const BRANCH_HEAD = '# branch.head ';
const BRANCH_UPSTREAM = '# branch.upstream ';
const BRANCH_AB = '# branch.ab ';
const DETACHED_HEAD = '(detached)';
const UNCHANGED_CODE = '.';
const ORDINARY_PATH_FIELD = 8;
const RENAMED_PATH_FIELD = 9;
const UNMERGED_PATH_FIELD = 10;

const STATUS_BY_CODE: Record<string, RepoChangeStatus> = {
  A: 'added',
  C: 'added',
  D: 'deleted',
  M: 'modified',
  R: 'renamed',
  T: 'modified',
};

const changeStatus = (codes: string): RepoChangeStatus => {
  const [staged = UNCHANGED_CODE, unstaged = UNCHANGED_CODE] = codes;
  return STATUS_BY_CODE[staged === UNCHANGED_CODE ? unstaged : staged] ?? 'modified';
};

const pathAfter = (record: string, field: number) => record.split(' ').slice(field).join(' ');

const parseCounts = (value: string) => {
  const [ahead = '', behind = ''] = value.split(' ');
  return { ahead: Math.abs(Number(ahead)) || 0, behind: Math.abs(Number(behind)) || 0 };
};

export const parsePorcelain = (out: string): PorcelainStatus => {
  const status: PorcelainStatus = { branch: null, upstream: null, ahead: 0, behind: 0, changes: [] };
  const records = out.split('\0');
  for (let index = 0; index < records.length; index += 1) {
    const record = records[index] ?? '';
    if (record.startsWith(BRANCH_HEAD)) {
      const head = record.slice(BRANCH_HEAD.length);
      status.branch = head === DETACHED_HEAD ? null : head;
    } else if (record.startsWith(BRANCH_UPSTREAM)) {
      status.upstream = record.slice(BRANCH_UPSTREAM.length);
    } else if (record.startsWith(BRANCH_AB)) {
      Object.assign(status, parseCounts(record.slice(BRANCH_AB.length)));
    } else if (record.startsWith('1 ')) {
      status.changes.push({ path: pathAfter(record, ORDINARY_PATH_FIELD), status: changeStatus(record.slice(2, 4)) });
    } else if (record.startsWith('2 ')) {
      status.changes.push({ path: pathAfter(record, RENAMED_PATH_FIELD), status: changeStatus(record.slice(2, 4)) });
      index += 1;
    } else if (record.startsWith('u ')) {
      status.changes.push({ path: pathAfter(record, UNMERGED_PATH_FIELD), status: 'conflict' });
    } else if (record.startsWith('? ')) {
      status.changes.push({ path: record.slice(2), status: 'untracked' });
    }
  }
  return status;
};
