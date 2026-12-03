import { embeddedId, isRecord } from '@core/data';
import type { Bundle, FieldDef } from '@core/model';

const KEY_VALUE_PATTERN = /^[\p{L}\p{N}_.-]{1,64}$/u;
const NUMERIC_PATTERN = /^\d+$/;

const isKeyValue = (value: unknown): value is string => typeof value === 'string' && KEY_VALUE_PATTERN.test(value) && !NUMERIC_PATTERN.test(value);

const keyCandidate = (def: FieldDef): string | null => {
  if (def.type !== 'object') return null;
  const found = Object.entries(def.fields).find(([, field]) => (field.type === 'string' || (field.type === 'ref' && !!field.separator)) && field.required);
  return found ? found[0] : null;
};

const valuesAreKeys = (values: unknown[]) => values.every(isKeyValue) && new Set(values).size === values.length;

export type ListKey = (item: unknown, index: number) => string | null;

const NO_KEY: ListKey = () => null;

export const listKeyOf = (bundle: Bundle, itemDef: FieldDef, items: unknown[]): ListKey => {
  if (itemDef.type === 'embed') {
    const ids = items.map((item) => embeddedId(bundle, itemDef.kind, item));
    return valuesAreKeys(ids) ? (_item, index) => ids[index] ?? null : NO_KEY;
  }
  const field = keyCandidate(itemDef);
  if (!field) return NO_KEY;
  const values = items.map((item) => (isRecord(item) ? item[field] : null));
  return valuesAreKeys(values) ? (item) => (isRecord(item) && typeof item[field] === 'string' ? item[field] : null) : NO_KEY;
};

export const keyFieldOf = (itemDef: FieldDef): string | null => keyCandidate(itemDef);

export const findListItem = (bundle: Bundle, itemDef: FieldDef | undefined, items: unknown[], segment: string): unknown => {
  if (itemDef) {
    const key = listKeyOf(bundle, itemDef, items);
    const found = items.find((item, index) => key(item, index) === segment);
    if (found != null) return found;
  }
  return NUMERIC_PATTERN.test(segment) ? items[Number(segment)] : undefined;
};
