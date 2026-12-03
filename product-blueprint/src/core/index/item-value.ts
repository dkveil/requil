import { childDef, isRecord, itemDef, kindObjectDef, splitPath } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

import type { IndexNode } from './index.types';
import { findListItem, listKeyOf } from './natural-key';

type Cursor = { value: unknown; def: FieldDef | undefined };

const descend = (bundle: Bundle, cursor: Cursor, segment: string): Cursor => {
  if (Array.isArray(cursor.value)) return { value: findListItem(bundle, itemDef(cursor.def), cursor.value, segment), def: itemDef(cursor.def) };
  return { value: isRecord(cursor.value) ? cursor.value[segment] : undefined, def: childDef(cursor.def, segment) };
};

export const itemValue = (bundle: Bundle, node: IndexNode, item: string): unknown => {
  const start: Cursor = { value: node.data, def: kindObjectDef(bundle, node.kind) };
  return splitPath(item).reduce((cursor, segment) => descend(bundle, cursor, segment), start).value;
};

const listHasKey = (bundle: Bundle, def: FieldDef, list: unknown, key: string) => {
  if (!Array.isArray(list)) return false;
  const keyOf = listKeyOf(bundle, def, list);
  return list.some((entry, index) => entry === key || keyOf(entry, index) === key);
};

const overlayHasItem = (bundle: Bundle, kind: string, id: string, key: string) =>
  Object.entries(bundle.entities).some(([ownerKind, entities]) =>
    Object.entries(bundle.kinds[ownerKind]?.fields ?? {}).some(([field, def]) => {
      if (def.type !== 'map' || def.keys?.kind !== kind || def.of.type !== 'list') return false;
      const itemDefinition = def.of.of;
      return entities.some((entity) => {
        const map = entity.data[field];
        return isRecord(map) && listHasKey(bundle, itemDefinition, map[id], key);
      });
    }),
  );

export const hasListItem = (bundle: Bundle, nodes: IndexNode[], item: string): boolean => {
  const [first] = nodes;
  if (!first) return false;
  if (nodes.some((node) => itemValue(bundle, node, item) != null)) return true;
  const key = splitPath(item).at(-1);
  return !!key && overlayHasItem(bundle, first.kind, first.id, key);
};

export const listItemKeys = (bundle: Bundle, node: IndexNode, list: string): string[] => {
  const value = itemValue(bundle, node, list);
  if (!Array.isArray(value)) return [];
  const def = itemDef(splitPath(list).reduce<FieldDef | undefined>((current, key) => childDef(current, key), kindObjectDef(bundle, node.kind)));
  const keyOf = def ? listKeyOf(bundle, def, value) : () => null;
  return value.map((entry, index) => keyOf(entry, index) ?? String(index));
};
