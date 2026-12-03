import { isRecord } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

import { listKeyOf } from './natural-key';

export type Siblings = { data: Record<string, unknown>; fields: Record<string, FieldDef> };

export type DataObjects = Record<string, unknown>[];

export type FieldVisit = { value: unknown; def: FieldDef; path: string; siblings: Siblings | null; objects: DataObjects };

export type DataVisitor = {
  field?: (visit: FieldVisit) => void;
  object?: (data: Record<string, unknown>, path: string, objects: DataObjects) => void;
};

export const joinPath = (path: string, key: string) => (path ? `${path}.${key}` : key);

const walkValue = (bundle: Bundle, visitor: DataVisitor, visit: FieldVisit): void => {
  const { value, def, path, objects } = visit;
  if (value == null) return;
  visitor.field?.(visit);
  if (def.type === 'list' && Array.isArray(value)) {
    const keyOf = listKeyOf(bundle, def.of, value);
    value.forEach((item, index) => {
      const segment = keyOf(item, index);
      walkValue(bundle, visitor, { value: item, def: def.of, path: segment ? joinPath(path, segment) : path, siblings: null, objects });
    });
    return;
  }
  if (def.type === 'object' && isRecord(value)) {
    walkObject(bundle, visitor, value, def.fields, path, objects);
    return;
  }
  if (def.type === 'map' && isRecord(value)) {
    for (const [key, item] of Object.entries(value)) walkValue(bundle, visitor, { value: item, def: def.of, path: joinPath(path, key), siblings: null, objects });
  }
};

export const walkObject = (bundle: Bundle, visitor: DataVisitor, data: Record<string, unknown>, fields: Record<string, FieldDef>, path = '', outer: DataObjects = []) => {
  const objects = [...outer, data];
  visitor.object?.(data, path, objects);
  const siblings: Siblings = { data, fields };
  for (const [key, def] of Object.entries(fields)) walkValue(bundle, visitor, { value: data[key], def, path: joinPath(path, key), siblings, objects });
};
