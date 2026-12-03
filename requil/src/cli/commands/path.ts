import { ancestorPath } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printList } from '../query-output';

export const runPath = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, 'path <dir> <address>');
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const lines = ancestorPath(context.indexed.index, resolved.entity.address);
  if (!lines.length) return reportError(`${resolved.entity.address} is not part of any hierarchy (a children field or a ref with parent: true).`, context.paging);
  printList({ items: lines, paging: context.paging, format: (line) => `${line.depth}\t${line.address}\t${line.summary}` });
  return 0;
};
