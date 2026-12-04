import { useMemo } from 'react';
import { focusLabels } from '../model/focus-labels';
import type { LayoutPositions } from '../model/force-layout';
import type { GraphFocus } from '../model/graph-focus';
import type { LinkGraph } from '../model/link-graph.types';

export const useFocusLabels = (graph: LinkGraph, positions: LayoutPositions, focus: GraphFocus | null, unit: number) => {
  const labels = useMemo(() => (focus ? focusLabels(graph, positions, focus, unit) : null), [graph, positions, focus, unit]);
  const members = useMemo(() => new Set(focus?.nodes ?? []), [focus]);
  return { labels, members };
};
