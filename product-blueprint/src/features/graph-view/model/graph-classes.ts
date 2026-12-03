import { LIT_CLASS } from '@shared/components';
import type { GraphItem } from './graph-model.types';

export const CLASS_PREFIX = 'bp-';
export const CARD_CLASS = 'bp-table';
export const FEATURE_CLASS = 'bp-feature';
export const REMOVED_CLASS = 'bp-removed';
export const DRAGGING_CLASS = 'bp-dragging';

export const prefixClasses = (names?: string) =>
  (names ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => `${CLASS_PREFIX}${name}`)
    .join(' ');

export const joinClasses = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ') || undefined;

type OriginProps = { className?: string; 'data-feature'?: string };

export const originProps = (item: GraphItem, litSwitch: string | null): OriginProps => {
  const origin = item.removedBy || item.by;
  if (!origin) return {};
  return {
    className: joinClasses(item.removedBy ? REMOVED_CLASS : FEATURE_CLASS, origin === litSwitch && LIT_CLASS),
    'data-feature': origin,
  };
};
