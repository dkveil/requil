import { matchFocus, neighbourhoodFocus, type GraphFocus } from './graph-focus';
import type { LinkGraph } from './link-graph.types';

type FocusParams = {
  graph: LinkGraph;
  visible: Uint8Array;
  hovered: number | null;
  matches: number[];
  selected: number | null;
  hasQuery: boolean;
};

export const graphFocusOf = ({ graph, visible, hovered, matches, selected, hasQuery }: FocusParams): GraphFocus | null => {
  const hover = hovered == null ? null : neighbourhoodFocus(graph, hovered, visible, true);
  if (hover) return hover;
  if (hasQuery) return matchFocus(graph, matches, visible);
  return selected == null ? null : neighbourhoodFocus(graph, selected, visible, false);
};
