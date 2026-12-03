import { ancestorPath } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printList } from '../query-output';

export const runPath = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, 'path <katalog> <adres>');
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const lines = ancestorPath(context.indexed.index, resolved.entity.address);
  if (!lines.length) return reportError(`${resolved.entity.address} nie należy do żadnej hierarchii (pole children albo ref z parent: true).`, context.paging);
  printList({ items: lines, paging: context.paging, format: (line) => `${line.depth}\t${line.address}\t${line.summary}` });
  return 0;
};
