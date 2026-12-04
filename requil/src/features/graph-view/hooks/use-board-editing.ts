import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import { formatAddress } from '@core/index';
import type { GraphViewConfig } from '@core/views';
import { useBundle, useProjectActions, useProjectIndex } from '@entities/project';
import { addressTitle } from '@features/details';
import { requestEntityCreate } from '@features/entity-lifecycle';
import { isTypingTarget } from '@features/shortcuts';
import type { CanvasApi, MenuAnchor } from '@shared/components';
import { nodeConfigOf, nodeDomId } from '../model/build-graph-nodes';
import type { EdgeSpec, GraphNode, RefEdge } from '../model/graph-model.types';
import { planLink, unlinkPatch, type LinkEnd, type LinkWrite } from '../model/link-plan';
import { nodeData } from '../model/ref-edges';
import type { LinkField } from '../model/ref-fields';
import type { LinkDrop } from './use-link-drag';
import type { useRefLinks } from './use-ref-links';

type Point = { x: number; y: number };

export type BoardOverlay =
  | { type: 'kinds'; anchor: MenuAnchor; point: Point }
  | { type: 'fields'; anchor: MenuAnchor; source: GraphNode; target: GraphNode; fields: LinkField[] }
  | { type: 'card'; anchor: MenuAnchor; node: GraphNode }
  | { type: 'replace'; source: GraphNode; target: GraphNode; current: string; write: LinkWrite }
  | { type: 'unlink'; edge: RefEdge }
  | { type: 'edit'; node: GraphNode }
  | null;

type UseBoardEditingParams = {
  viewId: string;
  config: GraphViewConfig;
  canvas: RefObject<CanvasApi | null>;
  nodes: GraphNode[];
  specs: EdgeSpec[];
  links: ReturnType<typeof useRefLinks>;
};

const CARD_SELECTOR = '.bp-table, #bp-bar, .bp-board-empty';
const DELETE_KEYS = new Set(['Delete', 'Backspace']);
const REF_EDGE_ATTRIBUTE = 'data-ref-edge';

export const isReadOnlyNode = (node: GraphNode) => !node.entity || !!node.entity.origin || !!node.addedBy;

export const useBoardEditing = ({ viewId, config, canvas, nodes, specs, links }: UseBoardEditingParams) => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const { setPositions, openPage } = useProjectActions();
  const [overlay, setOverlay] = useState<BoardOverlay>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const isEditable = config.editable && !!bundle;
  const kinds = useMemo(() => [...new Set(config.nodes.map((node) => node.kind))].filter((kind) => !!bundle?.kinds[kind]), [config.nodes, bundle]);
  const byDomId = useMemo(() => new Map(nodes.map((node) => [node.domId, node])), [nodes]);

  const titleOf = (node: GraphNode) => (bundle && index ? addressTitle(bundle, index, formatAddress(node.kind, node.id)) : node.id);
  const endOf = (node: GraphNode): LinkEnd => ({ kind: node.kind, id: node.id, title: titleOf(node), data: nodeData(node, links.overrides), isReadOnly: isReadOnlyNode(node) });
  const close = () => setOverlay(null);

  const create = (kind: string, point: Point) => {
    const nodeConfig = nodeConfigOf(config, kind);
    const grid = config.card.grid;
    const snapped = { x: Math.round(point.x / grid) * grid, y: Math.round(point.y / grid) * grid };
    close();
    requestEntityCreate({
      kind,
      preset: {},
      viewId,
      openAs: 'select',
      onCreated: (id) => {
        if (nodeConfig) setPositions(viewId, { [nodeDomId(nodeConfig, id)]: snapped });
      },
    });
  };

  const startCreate = (anchor: MenuAnchor, point: Point) => {
    if (!isEditable) return;
    const [only] = kinds;
    if (kinds.length === 1 && only) create(only, point);
    else if (kinds.length > 1) setOverlay({ type: 'kinds', anchor, point });
  };

  const createAtCenter = () => {
    const api = canvas.current;
    if (!api) return;
    const anchor = { left: window.innerWidth / 2, top: window.innerHeight / 2 };
    startCreate(anchor, api.toWorld(anchor.left, anchor.top));
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const api = canvas.current;
    if (!api || (event.target instanceof Element && event.target.closest(CARD_SELECTOR))) return;
    const anchor = { left: event.clientX, top: event.clientY };
    startCreate(anchor, api.toWorld(event.clientX, event.clientY));
  };

  const applyWrite = (source: GraphNode, write: LinkWrite) => {
    close();
    void links.write({ kind: source.kind, id: source.id, title: titleOf(source), patch: write.patch, override: write.override });
  };

  const resolveLink = (source: GraphNode, target: GraphNode, anchor: MenuAnchor, field?: LinkField) => {
    if (!bundle) return;
    const plan = planLink(bundle, endOf(source), endOf(target), field);
    if (plan.type === 'refused') {
      close();
      links.setNotice(plan.message);
    } else if (plan.type === 'choose') setOverlay({ type: 'fields', anchor, source, target, fields: plan.fields });
    else if (plan.type === 'replace') setOverlay({ type: 'replace', source, target, current: plan.current, write: plan });
    else applyWrite(source, plan);
  };

  const handleLinkDrop = ({ source, targetId, clientX, clientY }: LinkDrop) => {
    const target = targetId ? byDomId.get(targetId) : null;
    if (!target || target.domId === source.domId) return;
    resolveLink(source, target, { left: clientX, top: clientY });
  };

  const removeRef = (edge: RefEdge) => {
    const node = nodes.find((item) => item.kind === edge.kind && item.id === edge.id);
    close();
    setSelectedEdge(null);
    if (!node) return;
    const { patch, override } = unlinkPatch(nodeData(node, links.overrides), edge.field, edge.value, edge.isList);
    void links.write({ kind: node.kind, id: node.id, title: titleOf(node), patch, override });
  };

  const handlePress = (target: Element) => {
    const key = target.closest(`[${REF_EDGE_ATTRIBUTE}]`)?.getAttribute(REF_EDGE_ATTRIBUTE) ?? null;
    setSelectedEdge(key);
  };

  const openCardMenu = (node: GraphNode, event: ReactMouseEvent<HTMLElement>) => {
    event.preventDefault();
    setOverlay({ type: 'card', anchor: { left: event.clientX, top: event.clientY }, node });
  };

  useEffect(() => {
    if (!selectedEdge) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === 'Escape') setSelectedEdge(null);
      if (!DELETE_KEYS.has(event.key)) return;
      const edge = specs.find((item) => item.ref?.key === selectedEdge)?.ref;
      if (!edge || !isEditable) return;
      event.preventDefault();
      setOverlay({ type: 'unlink', edge });
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedEdge, specs, isEditable]);

  return {
    isEditable,
    canLink: isEditable && config.refEdges,
    kinds,
    overlay,
    selectedEdge,
    overrides: links.overrides,
    notice: links.notice,
    dismissNotice: links.dismiss,
    close,
    create,
    createAtCenter,
    handleDoubleClick,
    handleLinkDrop,
    handlePress,
    resolveLink,
    applyWrite,
    removeRef,
    openCardMenu,
    openEdit: (node: GraphNode) => setOverlay({ type: 'edit', node }),
    openPage: (node: GraphNode) => {
      close();
      openPage({ kind: node.kind, id: node.id });
    },
    titleOf,
  };
};
