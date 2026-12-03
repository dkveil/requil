import type { RawEdge } from './collect-edges';
import { andConditions, formatCondition, orConditions, type Condition, type ConditionResolver } from './conditions';
import type { IndexEdge } from './index.types';

type MergedEdge = { edge: RawEdge; conditions: Condition[] };

const edgeKey = (edge: RawEdge) => `${edge.from}\t${edge.path}\t${edge.rel}\t${edge.to}`;

export const mergeEdges = (edges: RawEdge[], conditions: ConditionResolver): IndexEdge[] => {
  const merged = new Map<string, MergedEdge>();
  for (const edge of edges) {
    const condition = andConditions(conditions.fullOfNode(edge.node), edge.local);
    const key = edgeKey(edge);
    const existing = merged.get(key);
    if (existing) existing.conditions.push(condition);
    else merged.set(key, { edge, conditions: [condition] });
  }
  return [...merged.values()].map(({ edge, conditions: alternatives }) => ({
    from: edge.from,
    path: edge.path,
    rel: edge.rel,
    to: edge.to,
    condition: formatCondition(orConditions(alternatives)),
  }));
};
