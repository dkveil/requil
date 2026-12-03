import type { Bundle, FieldDef } from '@core/model';

export const refKinds = (def: FieldDef | undefined): string[] => {
  if (def?.type !== 'ref') return [];
  return [...(def.kind ? [def.kind] : []), ...(def.kinds ?? [])];
};

export const referencedKinds = (def: FieldDef): string[] => {
  switch (def.type) {
    case 'ref':
      return refKinds(def);
    case 'list':
      return referencedKinds(def.of);
    case 'map':
      return [...(def.keys ? [def.keys.kind] : []), ...referencedKinds(def.of)];
    case 'object':
      return Object.values(def.fields).flatMap(referencedKinds);
    case 'children':
    case 'embed':
      return [def.kind];
    default:
      return [];
  }
};

export const kindObjectDef = (bundle: Bundle, kind: string): FieldDef | undefined => {
  const kindDef = bundle.kinds[kind];
  return kindDef ? { type: 'object', fields: kindDef.fields, open: kindDef.open } : undefined;
};

export const childDef = (def: FieldDef | undefined, key: string): FieldDef | undefined => {
  if (!def) return undefined;
  if (def.type === 'object') return def.fields[key];
  if (def.type === 'map') return def.of;
  if (def.type === 'list') return childDef(def.of, key);
  return undefined;
};

export const itemDef = (def: FieldDef | undefined): FieldDef | undefined => (def?.type === 'list' ? def.of : undefined);

export const defAtPath = (def: FieldDef | undefined, path: string): FieldDef | undefined =>
  path.split('.').reduce<FieldDef | undefined>((current, key) => childDef(current, key), def);
