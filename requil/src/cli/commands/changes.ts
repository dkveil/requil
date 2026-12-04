import { entityChanges, type EntityChange } from '@core/index';
import { loadIndexedProject } from '@server/project-fs';
import { readProjectChanges } from '@server/changes';

import { flagString, type ParsedArgs } from '../parse-args';
import { reportError } from '../query-context';
import { printList, readPaging } from '../query-output';

const USAGE = 'changes <dir> [--since <git revision | YYYY-MM-DD>] [--kind kind[,kind...]]';

const splitKinds = (value: string | null) =>
  (value ?? '')
    .split(',')
    .map((kind) => kind.trim())
    .filter(Boolean);

const formatChange = (change: EntityChange) => [change.address, change.status, change.date, change.commit ?? '-', change.summary || '-'].join('\t');

export const runChanges = async (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error(`Usage: ${USAGE}`);
  const paging = readPaging(parsed);
  const indexed = loadIndexedProject(dir);
  const read = await readProjectChanges(dir, flagString(parsed, 'since'));
  if (read.error != null) return reportError(read.error, paging);
  const changes = entityChanges(indexed.index, read.changes, splitKinds(flagString(parsed, 'kind')));
  const header = [`since ${read.since} (${read.source === 'git' ? 'git history and uncommitted files' : 'file times, no git repository'})`, 'address\tstatus\tdate\tcommit\tsummary'];
  printList({ items: changes, paging, format: formatChange, header });
  return 0;
};
