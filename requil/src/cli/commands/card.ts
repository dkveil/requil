import { buildEntityCard, CARD_GROUP_LIMIT, formatEntityCard, lookupItem } from '@core/index';

import { flagString, type ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printJsonWithin, printText } from '../query-output';

export const runCard = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, 'card <katalog> <adres> [--limit N]');
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const { indexed, paging } = context;
  if (resolved.item) {
    const lookup = lookupItem(indexed.index, resolved.entity, resolved.item);
    if (lookup.error != null) return reportError(lookup.error, paging, { suggestions: lookup.suggestions });
  }
  const limit = flagString(parsed, 'limit') ? paging.limit : CARD_GROUP_LIMIT;
  const cardWith = (groupLimit: number) => buildEntityCard(indexed.index, resolved.entity, groupLimit, resolved.item);
  if (paging.json) {
    printJsonWithin({ card: cardWith(limit), limit }, paging, (current) => (current.limit > 1 ? { card: cardWith(Math.floor(current.limit / 2)), limit: Math.floor(current.limit / 2) } : null));
    return 0;
  }
  printText(formatEntityCard(cardWith(limit), limit).join('\n'), { ...paging, offset: 0 });
  return 0;
};
