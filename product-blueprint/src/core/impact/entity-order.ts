import { childrenField, walkDepthFirst } from '@core/data';
import type { Bundle, Entity } from '@core/model';

export const depthFirstEntities = (bundle: Bundle, kind: string): Entity[] => {
  const entities = bundle.entities[kind] ?? [];
  const field = childrenField(bundle, kind);
  return field ? walkDepthFirst(entities, field) : entities;
};
