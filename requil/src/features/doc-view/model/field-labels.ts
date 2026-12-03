import type { FieldDef } from '@core/model';
import type { DocClassFrom } from '@core/views';

export const toText = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};

export const enumLabel = (def: FieldDef | undefined, value: unknown): string => {
  const text = toText(value);
  if (def?.type !== 'enum') return text;
  return def.values.find((item) => item.value === text)?.label || text;
};

export const classFromValue = ({ prefix, map }: Pick<DocClassFrom, 'prefix' | 'map'>, value: unknown): string => {
  const text = toText(value);
  return map ? (map[text] ?? '') : `${prefix}${text}`;
};
