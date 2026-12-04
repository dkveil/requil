import { useCallback, useMemo } from 'react';
import type { LinksViewConfig } from '@core/views';
import { useProjectActions, useProjectIndex, useSwitchEngine, useSwitchState, useViewState } from '@entities/project';
import { buildLinkGraph } from '../model/build-link-graph';
import type { LayoutPositions } from '../model/force-layout';
import { labelTiers } from '../model/label-tiers';
import { parseLinksViewState, placedPositions, type LinksViewState } from '../model/links-view-state';
import { useGraphLayout } from './use-graph-layout';

export const useLinksModel = (viewId: string, config: LinksViewConfig | null) => {
  const index = useProjectIndex();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const saved = useViewState(viewId);
  const { setViewState } = useProjectActions();
  const state = useMemo(() => parseLinksViewState(saved), [saved]);
  const update = useCallback((patch: Partial<LinksViewState>) => setViewState(viewId, patch), [setViewState, viewId]);

  const graph = useMemo(() => (index && config ? buildLinkGraph({ index, config }) : null), [index, config]);
  const handleLayoutDone = useCallback((layout: { signature: string; positions: LayoutPositions }) => update({ layout }), [update]);
  const layout = useGraphLayout({ graph, saved: state.layout, pins: state.pins, onDone: handleLayoutDone });
  const placed = useMemo(() => (layout.positions ? placedPositions(layout.positions, state.pins) : null), [layout.positions, state.pins]);
  const tiers = useMemo(() => (graph && placed ? labelTiers(graph.nodes, placed) : null), [graph, placed]);
  const enabled = useMemo(() => (engine?.enabled ? new Set(engine.enabledIds(switchState)) : null), [engine, switchState]);

  return { index, graph, state, update, placed, tiers, enabled, isArranging: layout.isArranging, progress: layout.progress };
};
