import { useMemo, useRef, useState } from 'react';
import type { ViewDef } from '@core/model';
import { parseLinksViewConfig } from '@core/views';
import type { CanvasApi } from '@shared/components';
import { graphFocusOf } from '../model/focus-of';
import { searchMatches } from '../model/graph-focus';
import { tierScale } from '../model/label-tiers';
import { computeVisibility } from '../model/visible-nodes';
import { useLinksActions } from './use-links-actions';
import { useLinksModel } from './use-links-model';
import { useNodeDrag } from './use-node-drag';
import { useViewFits } from './use-view-fits';
import { useZoomTier } from './use-zoom-tier';

export const useLinksView = (view: ViewDef) => {
  const parsed = useMemo(() => parseLinksViewConfig(view), [view]);
  const model = useLinksModel(view.id, parsed.config);
  const { graph, state, placed } = model;
  const canvas = useRef<CanvasApi>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const selected = graph && state.selected ? (graph.indexOf.get(state.selected) ?? null) : null;
  const hiddenGroups = useMemo(() => new Set(state.hidden), [state.hidden]);

  const visible = useMemo(
    () => (graph ? computeVisibility({ graph, enabled: model.enabled, hiddenGroups, focus: selected, depth: state.depth }) : new Uint8Array()),
    [graph, model.enabled, hiddenGroups, selected, state.depth],
  );
  const matches = useMemo(() => (graph ? searchMatches(graph, state.search, visible) : []), [graph, state.search, visible]);
  const actions = useLinksActions({ viewId: view.id, graph, state, update: model.update, canvas, placed });
  const nodeDrag = useNodeDrag({ canvas, onClick: actions.click, onDrop: actions.pin });
  const drawn = useMemo(() => {
    const dragged = nodeDrag.drag ? graph?.nodes[nodeDrag.drag.position] : null;
    return placed && dragged && nodeDrag.drag ? { ...placed, [dragged.address]: nodeDrag.drag.point } : placed;
  }, [placed, graph, nodeDrag.drag]);
  const focus = useMemo(
    () => (graph ? graphFocusOf({ graph, visible, hovered, matches, selected, hasQuery: !!state.search.trim() }) : null),
    [graph, visible, hovered, matches, selected, state.search],
  );

  const zoomTier = useZoomTier(canvas, svg, !!drawn);
  useViewFits({ canvas, viewId: view.id, isReady: !!drawn, depth: state.depth, selected, hidden: state.hidden, search: state.search, matchCount: matches.length });

  const visibleCount = visible.reduce((sum, value) => sum + value, 0);
  const filterKey = `${state.depth}|${state.selected}|${state.hidden.join(',')}|${model.enabled ? [...model.enabled].join(',') : ''}`;

  return {
    config: parsed.config,
    error: parsed.error,
    ...model,
    canvas,
    svg,
    selected,
    visible,
    visibleCount,
    matches,
    focus,
    drawn,
    filterKey,
    labelUnit: 1 / tierScale(zoomTier),
    dragged: nodeDrag.drag?.position ?? null,
    setHovered,
    startDrag: nodeDrag.startDrag,
    actions,
  };
};
