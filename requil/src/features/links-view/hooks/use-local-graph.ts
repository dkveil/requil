import { useCallback, useMemo, useState } from 'react';
import { formatAddress, type ProjectIndex } from '@core/index';
import { LinksViewConfigSchema } from '@core/views';
import { useProjectActions, useProjectIndex, useSwitchEngine, useSwitchState, useViewState } from '@entities/project';
import { buildLinkGraph } from '../model/build-link-graph';
import { focusLabels } from '../model/focus-labels';
import { computeForceLayout } from '../model/force-layout';
import { neighbourhoodFocus, wholeGraphFocus } from '../model/graph-focus';
import { LABEL_FONT_PX } from '../model/label-tiers';
import type { LinkGraph } from '../model/link-graph.types';
import { localSubgraph } from '../model/local-subgraph';
import { sceneBox } from '../model/scene-box';
import { computeVisibility } from '../model/visible-nodes';
import { useInView } from './use-in-view';

export const LOCAL_GRAPH_STATE_KEY = '@page';

const DEFAULT_CONFIG = LinksViewConfigSchema.parse({});
const CENTER: readonly [number, number] = [0, 0];
const graphs = new WeakMap<ProjectIndex, LinkGraph>();

const projectGraph = (index: ProjectIndex) => {
  const cached = graphs.get(index);
  if (cached) return cached;
  const graph = buildLinkGraph({ index, config: DEFAULT_CONFIG });
  graphs.set(index, graph);
  return graph;
};

const readLocalState = (saved: Record<string, unknown> | undefined) => ({
  isOpen: saved?.localGraph !== false,
  depth: saved?.localGraphDepth === 2 ? 2 : 1,
});

export const useLocalGraph = (kind: string, id: string) => {
  const index = useProjectIndex();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const saved = useViewState(LOCAL_GRAPH_STATE_KEY);
  const { setViewState } = useProjectActions();
  const { isOpen, depth } = readLocalState(saved);
  const [element, setElement] = useState<HTMLElement | null>(null);
  const isInView = useInView(element);
  const [hovered, setHovered] = useState<number | null>(null);
  const address = formatAddress(kind, id);
  const isActive = isOpen && isInView;

  const local = useMemo(() => {
    if (!isActive || !index) return null;
    const graph = projectGraph(index);
    const center = graph.indexOf.get(address);
    if (center == null) return null;
    const enabled = engine?.enabled ? new Set(engine.enabledIds(switchState)) : null;
    const allowed = computeVisibility({ graph, enabled, hiddenGroups: new Set(), focus: null, depth: 'all' });
    allowed[center] = 1;
    const sub = localSubgraph(graph, center, depth, allowed);
    const ids = sub.nodes.map((node) => node.address);
    const links = sub.edges.map((edge) => [edge.source, edge.target] as const);
    const positions = computeForceLayout({ ids, links, seed: sub.signature, pinned: { [address]: CENTER } });
    return { graph: sub, positions, visible: new Uint8Array(sub.nodes.length).fill(1) };
  }, [isActive, index, address, depth, engine, switchState]);

  const box = useMemo(() => (local ? sceneBox(local.graph, local.positions) : null), [local]);
  const labelUnit = box ? box.font / LABEL_FONT_PX : 1;
  const baseLabels = useMemo(() => (local ? focusLabels(local.graph, local.positions, wholeGraphFocus(local.graph, 0), labelUnit) : null), [local, labelUnit]);
  const focus = useMemo(() => (local && hovered != null ? neighbourhoodFocus(local.graph, hovered, local.visible, true) : null), [local, hovered]);

  const setOpen = useCallback((open: boolean) => setViewState(LOCAL_GRAPH_STATE_KEY, { localGraph: open }), [setViewState]);
  const setDepth = useCallback((next: number) => setViewState(LOCAL_GRAPH_STATE_KEY, { localGraphDepth: next }), [setViewState]);

  return { isOpen, depth, local, box, labelUnit, baseLabels, focus, setElement, setHovered, setOpen, setDepth, neighbourCount: local ? local.graph.nodes.length - 1 : 0 };
};
