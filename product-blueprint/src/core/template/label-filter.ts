import { findReferenced, isRefDef, itemDef } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

import type { ResolvedValue } from './resolve-path';

export type RefLabeler = (bundle: Bundle, def: FieldDef, id: string) => string;

const labelOne = (bundle: Bundle, def: FieldDef | undefined, value: unknown, labelRef: RefLabeler): unknown => {
  if (typeof value !== 'string' || !def) return value;
  if (def.type === 'enum') return def.values.find((entry) => entry.value === value)?.label ?? value;
  if (isRefDef(def)) return labelRef(bundle, def, value);
  return value;
};

export const applyLabel = (bundle: Bundle | null, resolved: ResolvedValue, labelRef: RefLabeler): unknown => {
  const { value, def } = resolved;
  if (!bundle || !def) return value;
  if (Array.isArray(value)) return value.map((item) => labelOne(bundle, itemDef(def), item, labelRef));
  return labelOne(bundle, def, value, labelRef);
};

export const referencedOrNull = (bundle: Bundle, def: FieldDef, id: string) => findReferenced(bundle, def, id) ?? null;
