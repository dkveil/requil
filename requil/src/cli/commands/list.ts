import { listEntities, queryKinds } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printList } from '../query-output';

export const runList = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'list <dir> <kind>');
  const result = listEntities(indexed.index, queryKinds(indexed.bundle), target);
  if (result.error != null) return reportError(result.error, paging);
  printList({ items: result.entities, paging, format: (entity) => `${entity.address}\t${entity.summary}` });
  return 0;
};
