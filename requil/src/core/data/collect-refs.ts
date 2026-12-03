import type { FieldDef, KindDef } from '@core/model';

import { refKinds } from './field-defs';
import { isRecord } from './record';
import { isSiblingItemRef, type RefDef } from './ref-target';

export type FoundRef = { path: string; kinds: string[]; value: string; def?: RefDef };

const join = (path: string, key: string | number) => (path ? `${path}.${key}` : String(key));

const walk = (def: FieldDef | undefined, value: unknown, path: string, found: FoundRef[]) => {
  if (!def || value == null) return;
  if (def.type === 'ref' && !isSiblingItemRef(def) && typeof value === 'string') {
    found.push({ path, kinds: refKinds(def), value, def });
    return;
  }
  if (def.type === 'children' && Array.isArray(value)) {
    value.forEach((item, index) => typeof item === 'string' && found.push({ path: join(path, index), kinds: [def.kind], value: item }));
    return;
  }
  if (def.type === 'list' && Array.isArray(value)) {
    value.forEach((item, index) => walk(def.of, item, join(path, index), found));
    return;
  }
  if (def.type === 'object' && isRecord(value)) {
    for (const [key, field] of Object.entries(def.fields)) walk(field, value[key], join(path, key), found);
    return;
  }
  if (def.type === 'map' && isRecord(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (def.keys) found.push({ path: join(path, key), kinds: [def.keys.kind], value: key });
      walk(def.of, item, join(path, key), found);
    }
  }
};

export const collectRefs = (kind: KindDef, data: Record<string, unknown>): FoundRef[] => {
  const found: FoundRef[] = [];
  walk({ type: 'object', fields: kind.fields }, data, '', found);
  return found;
};
