import { foldText } from '@core/index';
import type { LinkGraph, LinkGraphEdge } from './link-graph.types';

export type GraphFocus = { nodes: number[]; edges: LinkGraphEdge[]; primary: Set<number>; isDimming: boolean };

const WORD_PATTERN = /\s+/;

const isShown = (visible: Uint8Array, position: number) => !!visible[position];

const edgesBetween = (graph: LinkGraph, members: Set<number>, centers: Set<number>, visible: Uint8Array) =>
  graph.edges.filter((edge) => isShown(visible, edge.source) && isShown(visible, edge.target) && members.has(edge.source) && members.has(edge.target) && (centers.has(edge.source) || centers.has(edge.target)));

export const neighbourhoodFocus = (graph: LinkGraph, center: number, visible: Uint8Array, isDimming: boolean): GraphFocus | null => {
  if (!isShown(visible, center)) return null;
  const members = new Set([center, ...(graph.neighbours[center] ?? []).filter((other) => isShown(visible, other))]);
  const centers = new Set([center]);
  return { nodes: [...members], edges: edgesBetween(graph, members, centers, visible), primary: centers, isDimming };
};

export const wholeGraphFocus = (graph: LinkGraph, center: number): GraphFocus => ({
  nodes: graph.nodes.map((_, position) => position),
  edges: [],
  primary: new Set([center]),
  isDimming: false,
});

export const searchMatches = (graph: LinkGraph, query: string, visible: Uint8Array): number[] => {
  const words = foldText(query.trim()).split(WORD_PATTERN).filter(Boolean);
  if (!words.length) return [];
  return graph.nodes.flatMap((node, position) => {
    if (!isShown(visible, position)) return [];
    const text = foldText(`${node.title} ${node.id} ${node.kind}`);
    return words.every((word) => text.includes(word)) ? [position] : [];
  });
};

export const matchFocus = (graph: LinkGraph, matches: number[], visible: Uint8Array): GraphFocus => {
  const members = new Set(matches);
  return { nodes: matches, edges: edgesBetween(graph, members, members, visible), primary: members, isDimming: true };
};
