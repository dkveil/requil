import type { LinkGraph } from './link-graph.types';

export type DepthChoice = '1' | '2' | 'all';

type VisibilityParams = {
  graph: LinkGraph;
  enabled: Set<string> | null;
  hiddenGroups: ReadonlySet<string>;
  focus: number | null;
  depth: DepthChoice;
};

const TERM_SEPARATOR = ' ';
const ALTERNATIVE_SEPARATOR = '|';
const INHERITED_MARK = '^';
const ID_SEPARATOR = '/';

const literalHolds = (literal: string, enabled: Set<string>) => {
  const sign = literal[0];
  const address = literal.slice(1).replace(INHERITED_MARK, '');
  const id = address.slice(address.indexOf(ID_SEPARATOR) + 1);
  return sign === '-' ? !enabled.has(id) : enabled.has(id);
};

export const conditionHolds = (condition: string, enabled: Set<string> | null): boolean => {
  if (!condition || !enabled) return true;
  return condition
    .split(TERM_SEPARATOR)
    .filter(Boolean)
    .every((term) => term.split(ALTERNATIVE_SEPARATOR).some((literal) => literalHolds(literal, enabled)));
};

export const nodesWithin = (graph: LinkGraph, start: number, depth: number, allowed: Uint8Array): Set<number> => {
  const reached = new Set([start]);
  let frontier = [start];
  for (let step = 0; step < depth && frontier.length; step += 1) {
    const next: number[] = [];
    for (const node of frontier) {
      for (const other of graph.neighbours[node] ?? []) {
        if (reached.has(other) || !allowed[other]) continue;
        reached.add(other);
        next.push(other);
      }
    }
    frontier = next;
  }
  return reached;
};

export const computeVisibility = ({ graph, enabled, hiddenGroups, focus, depth }: VisibilityParams): Uint8Array => {
  const visible = new Uint8Array(graph.nodes.length);
  graph.nodes.forEach((node, position) => {
    visible[position] = !hiddenGroups.has(node.group) && conditionHolds(node.condition, enabled) ? 1 : 0;
  });
  if (focus == null || depth === 'all' || !visible[focus]) return visible;
  const near = nodesWithin(graph, focus, Number(depth), visible);
  return visible.map((value, position) => (value && near.has(position) ? 1 : 0));
};
