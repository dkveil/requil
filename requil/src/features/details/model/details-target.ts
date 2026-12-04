import { isVirtualKind } from '@core/data';
import type { Bundle } from '@core/model';
import type { SwitchEngine } from '@core/switches';
import type { DetailsTarget } from '@entities/project';

export const OPEN_QUESTIONS_TARGET = 'open-questions';

const KIND_SEPARATOR = ':';

export const isOpenQuestionsTarget = (target: DetailsTarget): boolean => !!target && 'special' in target && target.special === OPEN_QUESTIONS_TARGET;

export const switchKindOf = (engine: SwitchEngine): string | null => (engine.enabled && engine.config ? engine.config.kind : null);

export const decisionKindOf = (engine: SwitchEngine): string | null => engine.config?.open?.decisions?.kind ?? null;

export const encodeDetailsKey = (engine: SwitchEngine, kind: string, id: string): string =>
  kind === switchKindOf(engine) ? id : `${kind}${KIND_SEPARATOR}${id}`;

export const decodeDetailsKey = (bundle: Bundle, engine: SwitchEngine, key: string): DetailsTarget => {
  const separator = key.indexOf(KIND_SEPARATOR);
  const kind = separator > 0 ? key.slice(0, separator) : '';
  if (kind && (bundle.kinds[kind] || isVirtualKind(kind))) return { kind, id: key.slice(separator + 1) };
  const switchKind = switchKindOf(engine);
  return switchKind ? { kind: switchKind, id: key } : null;
};

export const isPanelBound = (engine: SwitchEngine, target: DetailsTarget): boolean => {
  if (!target) return false;
  if ('special' in target) return true;
  return target.kind === switchKindOf(engine) || (engine.enabled && target.kind === decisionKindOf(engine));
};

export const isSameEntity = (target: DetailsTarget, kind: string | null, id: string): boolean =>
  !!target && !('special' in target) && target.kind === kind && target.id === id;
