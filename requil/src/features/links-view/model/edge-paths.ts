import type { LayoutPositions } from './force-layout';
import type { LinkEdgeClass, LinkGraph, LinkGraphEdge } from './link-graph.types';

export type EdgePaths = Record<LinkEdgeClass, string>;

const round = (value: number) => Math.round(value * 10) / 10;

export const edgeSegment = (graph: LinkGraph, positions: LayoutPositions, edge: LinkGraphEdge) => {
  const from = positions[graph.nodes[edge.source]?.address ?? ''];
  const to = positions[graph.nodes[edge.target]?.address ?? ''];
  return from && to ? `M${round(from[0])} ${round(from[1])}L${round(to[0])} ${round(to[1])}` : '';
};

export const buildEdgePaths = (graph: LinkGraph, positions: LayoutPositions, isShown: (edge: LinkGraphEdge) => boolean): EdgePaths => {
  const parts: Record<LinkEdgeClass, string[]> = { hierarchy: [], reference: [], link: [], mention: [] };
  for (const edge of graph.edges) {
    if (!isShown(edge)) continue;
    const segment = edgeSegment(graph, positions, edge);
    if (segment) parts[edge.type].push(segment);
  }
  return { hierarchy: parts.hierarchy.join(''), reference: parts.reference.join(''), link: parts.link.join(''), mention: parts.mention.join('') };
};

export const EDGE_TYPES: LinkEdgeClass[] = ['hierarchy', 'reference', 'link', 'mention'];
