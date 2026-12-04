import type { LinkGraph } from './link-graph.types';
import { nodesWithin } from './visible-nodes';

export const LOCAL_GRAPH_MAX_NODES = 80;

export const localSubgraph = (graph: LinkGraph, center: number, depth: number, allowed: Uint8Array): LinkGraph => {
  const reached = [...nodesWithin(graph, center, depth, allowed)];
  const kept = [center, ...reached.filter((position) => position !== center).sort((a, b) => (graph.nodes[b]?.degree ?? 0) - (graph.nodes[a]?.degree ?? 0)).slice(0, LOCAL_GRAPH_MAX_NODES - 1)];
  const remap = new Map(kept.map((position, next) => [position, next]));
  const nodes = kept.flatMap((position) => {
    const node = graph.nodes[position];
    return node ? [{ ...node }] : [];
  });
  const edges = graph.edges.flatMap((edge) => {
    const source = remap.get(edge.source);
    const target = remap.get(edge.target);
    return source == null || target == null ? [] : [{ ...edge, source, target }];
  });
  const neighbours: number[][] = nodes.map(() => []);
  for (const edge of edges) {
    neighbours[edge.source]?.push(edge.target);
    neighbours[edge.target]?.push(edge.source);
  }
  return {
    nodes,
    edges,
    neighbours,
    indexOf: new Map(nodes.map((node, position) => [node.address, position])),
    groups: graph.groups,
    signature: `${graph.signature}:${center}:${depth}`,
  };
};
