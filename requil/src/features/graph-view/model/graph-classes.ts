import type { CSSProperties } from 'react';
import { LIT_CLASS } from '@shared/components';
import type { GraphItem, GraphLit } from './graph-model.types';

export const CLASS_PREFIX = 'bp-';
export const CARD_CLASS = 'bp-table';
export const FEATURE_CLASS = 'bp-feature';
export const REMOVED_CLASS = 'bp-removed';
export const DRAGGING_CLASS = 'bp-dragging';

const LIT_COLOR = '--bp-lit';

export const prefixClasses = (names?: string) =>
  (names ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => `${CLASS_PREFIX}${name}`)
    .join(' ');

export const joinClasses = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ') || undefined;

type OriginProps = { className?: string; 'data-feature'?: string };

type StageProps = { 'data-bp-stage-lit'?: ''; 'data-bp-stage-dim'?: '' };

export const isLitFeature = (lit: GraphLit, feature: string | undefined) => !!feature && !!lit.features?.has(feature);

export const originProps = (item: GraphItem, lit: GraphLit): OriginProps => {
  const origin = item.removedBy || item.by;
  if (!origin) return {};
  return {
    className: joinClasses(item.removedBy ? REMOVED_CLASS : FEATURE_CLASS, isLitFeature(lit, origin) && LIT_CLASS),
    'data-feature': origin,
  };
};

export const stageProps = ({ members }: GraphLit, ...domIds: string[]): StageProps => {
  if (!members) return {};
  return domIds.every((domId) => members.has(domId)) ? { 'data-bp-stage-lit': '' } : { 'data-bp-stage-dim': '' };
};

export const stageColor = ({ members }: GraphLit, domId: string): CSSProperties => {
  const color = members?.get(domId);
  return color ? ({ [LIT_COLOR]: color } as CSSProperties) : {};
};
