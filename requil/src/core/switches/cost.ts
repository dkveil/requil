import { readListMap, readPath } from '@core/data';
import type { Entity } from '@core/model';

import { pluralPl } from './plural';
import type { SwitchContext } from './switch-context';
import type { CostCounter, Overlay } from './switches-config.schema';

export type SwitchCost = Record<string, number>;

const countOverlay = (entity: Entity, overlay: Overlay): number => {
  const value = readPath(entity.data, overlay.source);
  if (Array.isArray(value)) return value.length;
  return readListMap(entity.data, overlay.source).reduce((sum, [, list]) => sum + list.length, 0);
};

export const switchCost = (context: SwitchContext, entity: Entity): SwitchCost =>
  Object.fromEntries(
    context.config.cost.counters.map((counter) => {
      const overlay = context.config.overlays.find((item) => item.id === counter.overlay);
      return [counter.overlay, overlay ? countOverlay(entity, overlay) : 0];
    }),
  );

export const sumCosts = (context: SwitchContext, costs: SwitchCost[]): SwitchCost =>
  Object.fromEntries(
    context.config.cost.counters.map((counter) => [
      counter.overlay,
      costs.reduce((sum, cost) => sum + (cost[counter.overlay] ?? 0), 0),
    ]),
  );

const counterLabel = (counter: CostCounter, count: number): string => {
  const [one, few, many] = counter.forms;
  return `${counter.sign}${pluralPl(count, one, few, many)}`;
};

export const costLabel = (context: SwitchContext, cost: SwitchCost): string => {
  const { counters, separator, empty } = context.config.cost;
  const parts = counters
    .filter((counter) => cost[counter.overlay])
    .map((counter) => counterLabel(counter, cost[counter.overlay] ?? 0));
  return parts.length ? parts.join(separator) : empty;
};
