import { compareText, findEntities } from '@core/index';

import { flagString, type ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printList } from '../query-output';

export const runFind = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'find <dir> <text> [--kind kind]');
  const kind = flagString(parsed, 'kind');
  const kinds = Object.keys(indexed.bundle.kinds).sort(compareText);
  if (kind && !kinds.includes(kind)) return reportError(`There is no kind “${kind}”. Kinds: ${kinds.join(', ')}.`, paging);
  const hits = findEntities(indexed.index, target, kind);
  if (!hits.length && !paging.json) {
    console.log(`Nothing matches “${target}”.`);
    return 1;
  }
  printList({ items: hits, paging, format: (hit) => `${hit.address}\t${hit.summary}\t${hit.where}` });
  return 0;
};
