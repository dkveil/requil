import { expandRefKinds, isRefDef, kindObjectDef } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';
import { fieldLabel } from '@features/entity-page';

export type LinkField = { field: string; label: string; isList: boolean; kinds: string[] };

const isPlainRef = (def: FieldDef | undefined) => isRefDef(def) && !def.by && !def.separator && !def.item && !def.loose && !def.also;

const linkFieldOf = (bundle: Bundle, field: string, def: FieldDef): LinkField | null => {
  const ref = def.type === 'list' ? def.of : def;
  if (!isPlainRef(ref) || !isRefDef(ref)) return null;
  const kinds = expandRefKinds(bundle, [...(ref.kind ? [ref.kind] : []), ...(ref.kinds ?? [])]);
  return kinds.length ? { field, label: fieldLabel(field), isList: def.type === 'list', kinds } : null;
};

export const linkFieldsOf = (bundle: Bundle, kind: string): LinkField[] => {
  const def = kindObjectDef(bundle, kind);
  if (def?.type !== 'object') return [];
  return Object.entries(def.fields).flatMap(([field, fieldDef]) => {
    const link = linkFieldOf(bundle, field, fieldDef);
    return link ? [link] : [];
  });
};

export const linkFieldsFor = (bundle: Bundle, sourceKind: string, targetKind: string): LinkField[] =>
  linkFieldsOf(bundle, sourceKind).filter((link) => link.kinds.includes(targetKind));

export const refValues = (value: unknown): string[] => {
  if (typeof value === 'string') return value ? [value] : [];
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
};
