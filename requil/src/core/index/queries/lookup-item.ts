import { splitPath } from '@core/data';

import { formatItemAddress } from '../address';
import type { IndexEntity, ProjectIndex } from '../index.types';
import { hasListItem, listItemKeys } from '../item-value';
import { closestNames } from './edit-distance';

const SUGGESTION_LIMIT = 5;

export type ItemLookup = { error: null } | { error: string; suggestions: string[] };

export const lookupItem = (index: ProjectIndex, entity: IndexEntity, item: string): ItemLookup => {
  const nodes = index.nodes.filter((node) => node.address === entity.address);
  const address = formatItemAddress(entity.address, item);
  const isReferenced = (index.incoming.get(entity.address) ?? []).some((edge) => edge.to === address);
  if (isReferenced || hasListItem(index.bundle, nodes, item)) return { error: null };
  const segments = splitPath(item);
  const list = segments.slice(0, -1).join('.');
  const keys = list ? [...new Set(nodes.flatMap((node) => listItemKeys(index.bundle, node, list)))] : [];
  const suggestions = closestNames(keys, segments.at(-1) ?? '', SUGGESTION_LIMIT).map((key) => formatItemAddress(entity.address, `${list}.${key}`));
  const hint = suggestions.length ? ` Did you mean: ${suggestions.join(', ')}?` : ' An item has the form list.key (e.g. fields.email).';
  return { error: `${entity.address} has no item “${item}”.${hint}`, suggestions };
};
