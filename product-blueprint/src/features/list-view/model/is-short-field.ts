import type { FieldDef } from '@core/model';

const SHORT_VALUE_MAX_CHARS = 60;

export const isShortField = (def: FieldDef | undefined, value: unknown) => {
  if (def?.type === 'text') return false;
  if (typeof value === 'number' || typeof value === 'boolean') return true;
  return typeof value === 'string' && value.length <= SHORT_VALUE_MAX_CHARS && !value.includes('\n');
};
