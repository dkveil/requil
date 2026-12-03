import { childrenField, walkDepthFirst } from '@core/data';
import type { EffectiveEntity, SwitchEngine, SwitchState } from '@core/switches';

import type { DetailsContext } from './details-model.types';

const shownCache = new WeakMap<SwitchEngine, WeakMap<SwitchState, Map<string, Set<string>>>>();

const reachableIds = (engine: SwitchEngine, state: SwitchState, entities: EffectiveEntity[], field: string): Set<string> =>
  new Set(walkDepthFirst(entities, field, (entity) => engine.isOn(state, entity.data)).map((entity) => entity.id));

const computeShown = ({ bundle, engine, switchState }: DetailsContext, kind: string): Set<string> => {
  const entities = engine.effective(switchState, kind);
  const field = childrenField(bundle, kind);
  if (field) return reachableIds(engine, switchState, entities, field);
  return new Set(entities.filter((entity) => engine.isOn(switchState, entity.data)).map((entity) => entity.id));
};

const kindsCache = (context: DetailsContext): Map<string, Set<string>> => {
  const byState = shownCache.get(context.engine) ?? new WeakMap<SwitchState, Map<string, Set<string>>>();
  shownCache.set(context.engine, byState);
  const byKind = byState.get(context.switchState) ?? new Map<string, Set<string>>();
  byState.set(context.switchState, byKind);
  return byKind;
};

export const isEntityShownByData = (context: DetailsContext, kind: string, id: string): boolean => {
  const byKind = kindsCache(context);
  const shown = byKind.get(kind) ?? computeShown(context, kind);
  byKind.set(kind, shown);
  return shown.has(id);
};
