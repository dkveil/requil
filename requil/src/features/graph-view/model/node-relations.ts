import { readText, referringNodes } from '@core/data';
import type { EffectiveEntity } from '@core/switches';
import type { ColorConfig } from '@core/views';
import { visibleEntities } from './build-graph-nodes';
import type { GraphEnv } from './graph-model.types';

export const nodeColor = ({ bundle }: GraphEnv, color: ColorConfig, id: string): string => {
  const source = (bundle.entities[color.kind] ?? []).find((entity) => readText(entity.data, color.match) === id);
  return (source && readText(source.data, color.value)) || color.default || '';
};

export const backrefEntities = ({ engine, switchState }: GraphEnv, kind: string, field: string, id: string): EffectiveEntity[] =>
  referringNodes(visibleEntities(engine, switchState, kind), field, id);
