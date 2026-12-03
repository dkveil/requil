import type { Finding } from '@core/model';

import { type SwitchContext, viewSwitch } from './switch-context';

type VisitState = 'active' | 'done';

const cycleKey = (cycle: string[]) => [...cycle].sort().join('|');

const findCycles = (graph: Map<string, string[]>): string[][] => {
  const states = new Map<string, VisitState>();
  const stack: string[] = [];
  const cycles = new Map<string, string[]>();
  const visit = (id: string) => {
    states.set(id, 'active');
    stack.push(id);
    for (const next of graph.get(id) ?? []) {
      const state = states.get(next);
      if (state === 'active') {
        const cycle = stack.slice(stack.indexOf(next));
        cycles.set(cycleKey(cycle), cycle);
        continue;
      }
      if (!state && graph.has(next)) visit(next);
    }
    stack.pop();
    states.set(id, 'done');
  };
  for (const id of graph.keys()) if (!states.has(id)) visit(id);
  return [...cycles.values()];
};

export const requiresCycleFindings = (context: SwitchContext): Finding[] => {
  const graph = new Map(context.switches.map((entity) => [entity.id, viewSwitch(context, entity).requires]));
  return findCycles(graph).map((cycle) => {
    const [first = ''] = cycle;
    const entity = context.byId.get(first);
    return {
      level: 'error',
      code: 'requires-cycle',
      message: `Cycle in ${context.config.fields.requires}: ${[...cycle, first].join(' -> ')}.`,
      file: entity?.file,
      kind: entity?.kind,
      id: first,
    };
  });
};
