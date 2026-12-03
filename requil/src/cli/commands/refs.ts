import { EDGE_RELATIONS, edgesOf, formatItemAddress, lookupItem, type EdgeDirection, type EdgeRelation, type IndexEdge } from '@core/index';

import { flagString, type ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printList } from '../query-output';

const isRelation = (value: string): value is EdgeRelation => EDGE_RELATIONS.some((relation) => relation === value);

const directionOf = (parsed: ParsedArgs): EdgeDirection => {
  const wantsIn = !!parsed.flags.in;
  const wantsOut = !!parsed.flags.out;
  if (wantsIn && !wantsOut) return 'in';
  if (wantsOut && !wantsIn) return 'out';
  return 'both';
};

const conditionCell = (edge: IndexEdge) => (edge.condition ? `\t[${edge.condition}]` : '');

const formatterFor = (direction: EdgeDirection, address: string) => {
  if (direction === 'in') return (edge: IndexEdge) => `${edge.from}\t${edge.path}\t${edge.rel}${edge.to === address ? '' : `\t${edge.to.slice(address.length)}`}${conditionCell(edge)}`;
  if (direction === 'out') return (edge: IndexEdge) => `${edge.path}\t${edge.rel}\t${edge.to}${conditionCell(edge)}`;
  return (edge: IndexEdge) => `${edge.from}\t${edge.path}\t${edge.rel}\t${edge.to}${conditionCell(edge)}`;
};

const headerFor = (direction: EdgeDirection, address: string) => {
  if (direction === 'in') return [`to: ${address}`, 'from\tpath\trelation[\t#item][\t[condition]]'];
  if (direction === 'out') return [`from: ${address}`, 'path\trelation\tto[\t[condition]]'];
  return ['from\tpath\trelation\tto[\t[condition]]'];
};

export const runRefs = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, `refs <dir> <address> [--in] [--out] [--rel ${EDGE_RELATIONS.join('|')}] [--kind kind]`);
  const rel = flagString(parsed, 'rel');
  if (rel && !isRelation(rel)) return reportError(`Unknown relation “${rel}”. Available: ${EDGE_RELATIONS.join(', ')}.`, context.paging);
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const { item, entity } = resolved;
  if (item) {
    const lookup = lookupItem(context.indexed.index, entity, item);
    if (lookup.error != null) return reportError(lookup.error, context.paging, { suggestions: lookup.suggestions });
  }
  const direction = directionOf(parsed);
  const edges = edgesOf(context.indexed.index, entity.address, { direction, rel: rel && isRelation(rel) ? rel : null, item, kind: flagString(parsed, 'kind') });
  const shown = item ? formatItemAddress(entity.address, item) : entity.address;
  printList({ items: edges, paging: context.paging, format: formatterFor(direction, item ? shown : entity.address), header: headerFor(direction, shown) });
  return 0;
};
