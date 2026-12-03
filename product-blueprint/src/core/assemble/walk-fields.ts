import type { FieldDef, KindDef } from '@core/model';
import { isRecord } from '@core/data';

export type ChildMapper = (kind: string, item: unknown) => unknown;

export const mapFieldValue = (kinds: Record<string, KindDef>, value: unknown, def: FieldDef, mapChild: ChildMapper): unknown => {
  if (value == null) return value;
  if (def.type === 'children' && Array.isArray(value)) return value.map((item) => mapChild(def.kind, item));
  if (def.type === 'list' && Array.isArray(value)) return value.map((item) => mapFieldValue(kinds, item, def.of, mapChild));
  if (def.type === 'object' && isRecord(value)) return mapFields(kinds, value, def.fields, mapChild);
  if (def.type === 'map' && isRecord(value)) {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapFieldValue(kinds, item, def.of, mapChild)]));
  }
  if (def.type === 'embed' && isRecord(value)) return mapFields(kinds, value, kinds[def.kind]?.fields ?? {}, mapChild);
  return value;
};

export const mapFields = (
  kinds: Record<string, KindDef>,
  data: Record<string, unknown>,
  fields: Record<string, FieldDef>,
  mapChild: ChildMapper,
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const def = fields[key];
    result[key] = def ? mapFieldValue(kinds, value, def, mapChild) : value;
  }
  return result;
};

export const childIdsOfKind = (kinds: Record<string, KindDef>, data: Record<string, unknown>, fields: Record<string, FieldDef>, kind: string) => {
  const found: string[] = [];
  mapFields(kinds, data, fields, (childKind, item) => {
    if (childKind === kind && typeof item === 'string') found.push(item);
    return item;
  });
  return found;
};
