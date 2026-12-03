import { isRecord } from '@core/data';
import type { ConditionKeys } from '@core/model';

import type { SwitchState } from './switch-state';

export const conditionOf = (item: unknown, key: string): string => {
  if (!isRecord(item)) return '';
  const value = item[key];
  return typeof value === 'string' ? value : '';
};

const isEntityLike = (item: unknown): item is { data: Record<string, unknown> } =>
  isRecord(item) && isRecord(item.data) && typeof item.kind === 'string' && typeof item.file === 'string';

export const isPresent = (conditions: ConditionKeys, state: SwitchState, item: unknown): boolean => {
  const target = isEntityLike(item) ? item.data : item;
  const when = conditionOf(target, conditions.when);
  const unless = conditionOf(target, conditions.unless);
  return (!when || !!state.values[when]) && !(unless && state.values[unless]);
};
