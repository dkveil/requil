import { subtreeLines } from '@core/index';

import { flagString, type ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printList } from '../query-output';

const DEFAULT_DEPTH = 3;
const INDENT = '  ';

const readDepth = (parsed: ParsedArgs) => {
  const value = flagString(parsed, 'depth');
  const depth = value == null ? DEFAULT_DEPTH : Number(value);
  if (!Number.isInteger(depth) || depth < 0) throw new Error('--depth wymaga liczby całkowitej >= 0.');
  return depth;
};

export const runSubtree = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, 'subtree <katalog> <adres> [--depth N]');
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const depth = readDepth(parsed);
  const lines = subtreeLines(context.indexed.index, resolved.entity.address, depth);
  if (!lines.length) return reportError(`${resolved.entity.address} nie należy do żadnej hierarchii (pole children albo ref z parent: true).`, context.paging);
  const format = (line: (typeof lines)[number]) => {
    const hidden = line.depth === depth && line.children ? ` [+${line.children}]` : '';
    return `${INDENT.repeat(line.depth)}${line.address}\t${line.summary}${hidden}`;
  };
  printList({ items: lines, paging: context.paging, format });
  return 0;
};
