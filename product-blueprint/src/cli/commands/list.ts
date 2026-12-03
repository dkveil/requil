import { listEntities } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printList } from '../query-output';

export const runList = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'list <katalog> <rodzaj>');
  const result = listEntities(indexed.index, Object.keys(indexed.bundle.kinds), target);
  if (result.error != null) return reportError(result.error, paging);
  printList({ items: result.entities, paging, format: (entity) => `${entity.address}\t${entity.summary}` });
  return 0;
};
