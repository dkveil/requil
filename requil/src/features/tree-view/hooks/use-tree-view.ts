import { useCallback, useEffect, useEffectEvent, useMemo, useRef, type RefObject } from 'react';
import { TEMPORARY_KEY } from '@core/concepts';
import { builtPatch } from '../model/built-patch';
import { reportSaveError, usePendingFocus, useProjectActions } from '@entities/project';
import type { CanvasApi, FitOptions } from '@shared/components';
import type { TreeCardMode, TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from '../model/build-tree-nodes';
import type { FocusBounds } from '../model/index-layers';
import { collectFocus, type FocusArea, type Spotlight } from '../model/spotlight';
import type { TreeModel } from '../model/tree-model';
import type { VisibleEntry } from '../model/tree-structure';
import { useBodyClass } from '@shared/lib/use-body-class';
import { useEscapeKey } from './use-escape-key';
import { useFullLayout } from './use-full-layout';
import { useRememberedSelection } from './use-remembered-selection';
import { usePlanMarks, type PlanMarks } from './use-plan-marks';
import { useTreeLayers, type TreeLayerActions } from './use-tree-layers';
import { useTreeModel } from './use-tree-model';
import { useTreeViewState, type UseTreeViewStateResult } from './use-tree-view-state';
import { useViewRequests } from './use-view-requests';

const NODE_OPEN_CLASS = 'bp-node-open';
const FIT_SELECTOR = '.bp-diagram, .bp-tree';
const PRESSABLE_SELECTOR = '.bp-node, .bp-step.bp-ref';
const NODE_CLASS = 'bp-node';
const NO_ROOTS: TreeNode[] = [];
const NO_EXITS: ReadonlySet<string> = new Set();

export type TreeActions = Omit<TreeLayerActions, 'reveal'> & {
  selectNode: (id: string) => void;
  forceSelect: (id: string) => void;
  showAnchor: (target: string) => void;
  setMode: (mode: TreeCardMode) => void;
  toggleIndex: () => void;
  toggleLegend: () => void;
  setShowThumbs: (isShown: boolean) => void;
  toggleJoinPaths: () => void;
  toggleWideFocus: () => void;
  toggleScopeStart: (id: string) => void;
  toggleTemporary: (id: string) => void;
  toggleBuilt: (id: string) => void;
  togglePlanMarks: () => void;
  toggleDimUnbuilt: () => void;
  toggleOnlyBuilt: () => void;
  jumpTo: (id: string) => void;
  handlePress: (target: Element) => void;
};

export type UseTreeViewResult = {
  model: TreeModel | null;
  state: UseTreeViewStateResult;
  isFull: boolean;
  selected: string;
  roots: TreeNode[];
  entries: VisibleEntry[];
  spot: Spotlight;
  exits: ReadonlySet<string>;
  bounds: FocusBounds;
  marks: PlanMarks;
  detailEntry: VisibleEntry | null;
  actions: TreeActions;
  canvasRef: RefObject<CanvasApi | null>;
  layerRef: RefObject<HTMLDivElement | null>;
  treeRef: RefObject<HTMLDivElement | null>;
  fullLayout: ReturnType<typeof useFullLayout>['layout'];
  fit: () => FitOptions;
};

export const useTreeView = (viewId: string, config: TreeViewConfig): UseTreeViewResult => {
  const state = useTreeViewState(viewId, config);
  const model = useTreeModel(config, state.hidden, state.joinPaths, state.onlyBuilt);
  const pendingFocus = usePendingFocus(viewId);
  const { consumeFocus, patchEntity } = useProjectActions();
  const canvasRef = useRef<CanvasApi>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useRememberedSelection(viewId);
  const { spotlight, cardMode, indexOpen, legendOpen, wideFocus } = state;
  const isFull = cardMode === 'full';
  const roots = model?.allRoots ?? NO_ROOTS;
  const entries = useMemo(() => model?.visibleNodes() ?? [], [model]);
  const hasScope = !!model?.config.scope && !wideFocus;
  const focus = useMemo<FocusArea | null>(() => {
    if (!model) return null;
    const { graph } = model;
    return collectFocus({
      entries,
      visibleChildren: model.visibleChildren,
      id: spotlight,
      isBoundary: hasScope ? model.isScopeStart : undefined,
      linkTargets: graph ? (node) => graph.linksFrom(node.id).map((link) => link.to) : undefined,
    });
  }, [model, entries, spotlight, hasScope]);
  const spot = focus?.lit ?? null;
  const exits = focus?.exits ?? NO_EXITS;
  const bounds = useMemo<FocusBounds>(
    () => ({ boundaries: new Set(hasScope && model ? model.everyNode.filter(model.isScopeStart).map((node) => node.id) : []), exits }),
    [model, hasScope, exits],
  );
  const marks = usePlanMarks({ model, isOn: state.planMarks, dimUnbuilt: state.dimUnbuilt || !!model?.showsOnlyBuilt });
  const found = entries.find((entry) => entry.node.id === selected) ?? null;
  const detailEntry = found && !isFull ? found : null;
  useBodyClass(NODE_OPEN_CLASS, !!detailEntry);
  const { layout: fullLayout, settledRef } = useFullLayout({ isFull, treeRef, model, roots });

  const fitOptionsRef = useRef<FitOptions>({ selector: FIT_SELECTOR });
  const { viewport } = config;
  fitOptionsRef.current = {
    selector: FIT_SELECTOR,
    padLeft: indexOpen ? viewport.indexPad : viewport.edgePad,
    padRight: detailEntry ? viewport.panelPad : viewport.edgePad,
  };
  const fit = useCallback(() => fitOptionsRef.current, []);

  const request = useViewRequests({ config, canvasRef, layerRef, settledRef, isFull, indexOpen, fitOptions: fit, onJumped: setSelected });

  const { reveal, ...layers } = useTreeLayers({ model, state, spot, request, clearSelection: () => setSelected('') });
  useEscapeKey(!!spot, layers.clearSpotlight);

  const showNode = (joinedId: string) => {
    const id = model?.graph?.sourceOf(joinedId)?.id ?? joinedId;
    reveal(id);
    request({ type: 'jump', id });
  };

  const showAnchor = (target: string) => {
    if (!model) return;
    const anchor = model.resolveAnchor(target);
    if (!anchor) return;
    const hasAnchor = (node: TreeNode) => model.anchorOf(node) === anchor;
    const node = entries.map((entry) => entry.node).find(hasAnchor) ?? model.everyNode.find(hasAnchor);
    if (!node) return;
    showNode(node.id);
  };

  const handlePendingFocus = useEffectEvent((kind: string, id: string) => {
    if (model?.hasKind(kind)) showNode(id);
  });

  useEffect(() => {
    if (!pendingFocus) return;
    consumeFocus(pendingFocus.seq);
    handlePendingFocus(pendingFocus.kind, pendingFocus.id);
  }, [pendingFocus, consumeFocus]);

  const selectNode = (id: string) => setSelected((current) => (current === id ? '' : id));

  const actions: TreeActions = {
    ...layers,
    selectNode,
    forceSelect: setSelected,
    showAnchor,
    setMode: (mode) => {
      state.update({ cardMode: mode });
      setSelected('');
      request({ type: 'fit', spot: !!spot });
    },
    toggleIndex: () => state.update({ indexOpen: !indexOpen }),
    toggleLegend: () => state.update({ legendOpen: !legendOpen }),
    setShowThumbs: (isShown) => state.update({ showThumbs: isShown }),
    toggleJoinPaths: () => {
      state.update({ joinPaths: !state.joinPaths });
      setSelected('');
      request({ type: 'fit', spot: !!spot });
    },
    toggleWideFocus: () => {
      state.update({ wideFocus: !wideFocus });
      if (spot) request({ type: 'fit', spot: true, animate: true });
    },
    toggleScopeStart: (id) => {
      const node = model?.everyNode.find((item) => item.id === id);
      const field = model?.config.scope?.field;
      if (!model || !node?.entity || !field) return;
      const patch = model.isScopeStart(node) ? { unset: [field] } : { set: { [field]: true } };
      patchEntity(node.kind, node.entity.id, patch).catch(reportSaveError);
    },
    toggleTemporary: (id) => {
      const node = model?.everyNode.find((item) => item.id === id);
      if (!model || !node?.entity) return;
      const patch = model.ownTemporaryOf(node) != null ? { unset: [TEMPORARY_KEY] } : { set: { [TEMPORARY_KEY]: true } };
      patchEntity(node.kind, node.entity.id, patch).catch(reportSaveError);
    },
    toggleBuilt: (id) => {
      const node = model?.everyNode.find((item) => item.id === id);
      if (!model || !node?.entity) return;
      patchEntity(node.kind, node.entity.id, builtPatch(model.isBuilt(node))).catch(reportSaveError);
    },
    togglePlanMarks: () => state.update({ planMarks: !state.planMarks }),
    toggleDimUnbuilt: () => state.update({ dimUnbuilt: !state.dimUnbuilt }),
    toggleOnlyBuilt: () => {
      state.update({ onlyBuilt: !state.onlyBuilt });
      setSelected('');
      request({ type: 'fit', spot: !!spot });
    },
    jumpTo: showNode,
    handlePress: (target) => {
      const pressed = target.closest<HTMLElement>(PRESSABLE_SELECTOR);
      if (!pressed) return;
      const goto = pressed.dataset.goto;
      if (goto) return showAnchor(goto);
      const id = pressed.dataset.node;
      if (id && pressed.classList.contains(NODE_CLASS)) selectNode(id);
    },
  };

  return { model, state, isFull, selected, roots, entries, spot, exits, bounds, marks, detailEntry, actions, canvasRef, layerRef, treeRef, fullLayout, fit };
};
