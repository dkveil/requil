import type { Bundle } from '@core/model';

import { readPath } from './path';

export const ALIAS_SEPARATOR = ':';

const DEFAULT_ID_FIELD = 'id';

export const idFieldOf = (bundle: Bundle, kind: string): string => {
  const idField = bundle.kinds[kind]?.idField;
  return typeof idField === 'string' ? idField : DEFAULT_ID_FIELD;
};

export const embeddedId = (bundle: Bundle, kind: string, value: unknown): string => {
  const id = readPath(value, idFieldOf(bundle, kind));
  return typeof id === 'string' ? id : '';
};
