import { useCallback, useEffect, useEffectEvent, useMemo, useRef, type RefObject } from 'react';
import { usePendingFocus, useProjectActions } from '@entities/project';
import type { CanvasApi, FitOptions } from '@shared/components';
import type { TreeCardMode, TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from '../model/build-tree-nodes';
import type { TreeModel } from '../model/tree-model';
import type { VisibleEntry } from '../model/tree-structure';
import { useBodyClass } from '@shared/lib/use-body-class';
import { useFullLayout } from './use-full-layout';
import { useRememberedSelection } from './use-remembered-selection';
import { useTreeModel } from './use-tree-model';
import { useTreeViewState, type UseTreeViewStateResult } from './use-tree-view-state';
import { useViewRequests } from './use-view-requests';

const NODE_OPEN_CLASS = 'bp-node-open';
const FIT_SELECTOR = '.bp-diagram, .bp-tree';
const PRESSABLE_SELECTOR = '.bp-node, .bp-step.bp-ref';
const NODE_CLASS = 'bp-node';

export type TreeActions = {
  selectNode: (id: string) => void;
  forceSelect: (id: string) => void;
  showAnchor: (target: string) => void;
  setFocus: (anchor: string) => void;
  setMode: (mode: TreeCardMode) => void;
  toggleIndex: () => void;
  setShowThumbs: (isShown: boolean) => void;
  handlePress: (target: Element) => void;
};

export type UseTreeViewResult = {
  model: TreeModel | null;
  state: UseTreeViewStateResult;
  isFull: boolean;
  selected: string;
  roots: TreeNode[];
  entries: VisibleEntry[];
  detailEntry: VisibleEntry | null;
  actions: TreeActions;
  canvasRef: RefObject<CanvasApi | null>;
  layerRef: RefObject<HTMLDivElement | null>;
  treeRef: RefObject<HTMLDivElement | null>;
  fullLayout: ReturnType<typeof useFullLayout>['layout'];
  fit: () => FitOptions;
};

export const useTreeView = (viewId: string, config: TreeViewConfig): UseTreeViewResult => {
  const model = useTreeModel(config);
  const state = useTreeViewState(viewId, config);
  const pendingFocus = usePendingFocus(viewId);
  const { consumeFocus } = useProjectActions();
  const canvasRef = useRef<CanvasApi>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useRememberedSelection(viewId);
  const { focus, cardMode, indexOpen } = state;
  const isFull = cardMode === 'full' || (cardMode === 'auto' && !!focus);
  const roots = useMemo(() => model?.visibleRoots(focus) ?? [], [model, focus]);
  const entries = useMemo(() => model?.visibleNodes(focus) ?? [], [model, focus]);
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

  const isVisible = (id: string) => entries.some((entry) => entry.node.id === id);

  const showNode = (id: string) => {
    if (focus && !isVisible(id)) state.update({ focus: '' });
    request({ type: 'jump', id });
  };

  const showAnchor = (target: string) => {
    if (!model) return;
    const anchor = model.resolveAnchor(target);
    if (!anchor) return;
    const hasAnchor = (node: TreeNode) => model.anchorOf(node) === anchor;
    const node = entries.map((entry) => entry.node).find(hasAnchor) ?? model.everyNode.find(hasAnchor);
    if (!node) return;
    if (!isVisible(node.id)) state.update({ focus: '' });
    request({ type: 'jump', id: node.id });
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
    selectNode,
    forceSelect: setSelected,
    showAnchor,
    setFocus: (anchor) => {
      state.update({ focus: anchor });
      setSelected('');
      request({ type: 'fit' });
    },
    setMode: (mode) => {
      state.update({ cardMode: mode });
      setSelected('');
      request({ type: 'fit' });
    },
    toggleIndex: () => state.update({ indexOpen: !indexOpen }),
    setShowThumbs: (isShown) => state.update({ showThumbs: isShown }),
    handlePress: (target) => {
      const pressed = target.closest<HTMLElement>(PRESSABLE_SELECTOR);
      if (!pressed) return;
      const goto = pressed.dataset.goto;
      if (goto) return showAnchor(goto);
      const id = pressed.dataset.node;
      if (id && pressed.classList.contains(NODE_CLASS)) selectNode(id);
    },
  };

  return { model, state, isFull, selected, roots, entries, detailEntry, actions, canvasRef, layerRef, treeRef, fullLayout, fit };
};
