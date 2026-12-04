import { useEffect, useRef, type RefObject } from 'react';
import { formatAddress } from '@core/index';
import { usePendingFocus, useProjectActions } from '@entities/project';
import { openWikiTarget, showDetails } from '@features/details';
import type { CanvasApi } from '@shared/components';
import type { LayoutPoint, LayoutPositions } from '../model/force-layout';
import type { LinkGraph } from '../model/link-graph.types';
import type { LinksViewState } from '../model/links-view-state';
import type { DepthChoice } from '../model/visible-nodes';

type UseLinksActionsParams = {
  viewId: string;
  graph: LinkGraph | null;
  state: LinksViewState;
  update: (patch: Partial<LinksViewState>) => void;
  canvas: RefObject<CanvasApi | null>;
  placed: LayoutPositions | null;
};

const VIEWPORT_SELECTOR = '#bp-viewport';
const DOUBLE_CLICK_MS = 450;
const FOCUS_ZOOM = 1.2;

const isCanvasKeyTarget = (target: EventTarget | null) =>
  target === document.body || (target instanceof Element && !!target.closest(VIEWPORT_SELECTOR));

export const useLinksActions = ({ viewId, graph, state, update, canvas, placed }: UseLinksActionsParams) => {
  const { openPage, consumeFocus } = useProjectActions();
  const pending = usePendingFocus(viewId);
  const lastClick = useRef({ position: -1, time: 0 });

  const nodeOf = (position: number) => graph?.nodes[position] ?? null;

  const select = (position: number) => {
    const node = nodeOf(position);
    if (!node) return;
    update({ selected: node.address });
    showDetails({ kind: node.kind, id: node.id });
  };

  const open = (position: number) => {
    const node = nodeOf(position);
    if (!node) return;
    update({ selected: node.address });
    openWikiTarget(node.kind, node.id, (kind, id) => openPage({ kind, id }));
  };

  const click = (position: number) => {
    const now = performance.now();
    const isDouble = lastClick.current.position === position && now - lastClick.current.time < DOUBLE_CLICK_MS;
    lastClick.current = { position: isDouble ? -1 : position, time: now };
    if (isDouble) open(position);
    else select(position);
  };

  const pin = (position: number, point: LayoutPoint) => {
    const node = nodeOf(position);
    if (node) update({ pins: { ...state.pins, [node.address]: point } });
  };

  const toggleGroup = (key: string) => update({ hidden: state.hidden.includes(key) ? state.hidden.filter((item) => item !== key) : [...state.hidden, key] });

  const setDepth = (depth: DepthChoice) => update({ depth });

  const setSearch = (search: string) => update({ search });

  const unpinAll = () => update({ pins: {} });

  const selectedPosition = graph && state.selected ? graph.indexOf.get(state.selected) : undefined;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isCanvasKeyTarget(event.target) || selectedPosition == null) return;
      if (event.key === 'Enter') open(selectedPosition);
      if (event.key === 'Escape') update({ selected: '' });
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  });

  useEffect(() => {
    if (!pending || !graph || !placed) return;
    consumeFocus(pending.seq);
    const address = formatAddress(pending.kind, pending.id);
    const point = placed[address];
    if (!point) return;
    update({ selected: address, search: '', hidden: [] });
    canvas.current?.centerOn({ x: point[0], y: point[1], minZoom: FOCUS_ZOOM, screenY: window.innerHeight / 2 });
  }, [pending, graph, placed, consumeFocus, update, canvas]);

  return { select, click, open, pin, toggleGroup, setDepth, setSearch, unpinAll, clearSelection: () => update({ selected: '' }) };
};
