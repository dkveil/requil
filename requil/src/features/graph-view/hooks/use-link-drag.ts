import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { CanvasApi } from '@shared/components';
import type { GraphNode } from '../model/graph-model.types';

type Point = { x: number; y: number };

export type LinkDrag = { sourceId: string; from: Point; to: Point; targetId: string | null };

export type LinkDrop = { source: GraphNode; targetId: string | null; clientX: number; clientY: number };

type UseLinkDragParams = { canvas: RefObject<CanvasApi | null>; anchorY: number; onDrop: (drop: LinkDrop) => void };

const CARD_SELECTOR = '.bp-table';
const ID_ATTRIBUTE = 'data-id';

const cardIdAt = (clientX: number, clientY: number) => document.elementFromPoint(clientX, clientY)?.closest(CARD_SELECTOR)?.getAttribute(ID_ATTRIBUTE) ?? null;

export const useLinkDrag = ({ canvas, anchorY, onDrop }: UseLinkDragParams) => {
  const [drag, setDrag] = useState<LinkDrag | null>(null);

  const startLink = (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => {
    const card = event.currentTarget.closest<HTMLElement>(CARD_SELECTOR);
    if (!card) return;
    const from = { x: card.offsetLeft + card.offsetWidth, y: card.offsetTop + anchorY };
    const isStarted = canvas.current?.startDrag(event, {
      onMove: ({ dx, dy }, move) => {
        const targetId = cardIdAt(move.clientX, move.clientY);
        setDrag({ sourceId: node.domId, from, to: { x: from.x + dx, y: from.y + dy }, targetId: targetId === node.domId ? null : targetId });
      },
      onEnd: (end) => {
        setDrag(null);
        onDrop({ source: node, targetId: cardIdAt(end.clientX, end.clientY), clientX: end.clientX, clientY: end.clientY });
      },
    });
    if (isStarted) {
      event.preventDefault();
      setDrag({ sourceId: node.domId, from, to: from, targetId: null });
    }
  };

  return { linkDrag: drag, startLink };
};
