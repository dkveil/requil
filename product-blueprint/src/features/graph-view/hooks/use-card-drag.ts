import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { Position } from '@core/model';
import { useProjectActions } from '@entities/project';
import { CLICK_THRESHOLD_PX, type CanvasApi } from '@shared/components';
import type { GraphNode } from '../model/graph-model.types';

type Dragged = { domId: string; position: Position | null };

type UseCardDragParams = { canvas: RefObject<CanvasApi | null>; viewId: string; grid: number; onCardClick?: (node: GraphNode) => void };

const INTERACTIVE_SELECTOR = 'button, a, input, select, textarea, [role=button]';

const isInteractiveTarget = (target: EventTarget | null) => target instanceof Element && !!target.closest(INTERACTIVE_SELECTOR);

type UseCardDragResult = {
  dragged: Dragged | null;
  startDrag: (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => void;
};

export const useCardDrag = ({ canvas, viewId, grid, onCardClick }: UseCardDragParams): UseCardDragResult => {
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const { setPositions } = useProjectActions();
  const snap = (value: number) => Math.round(value / grid) * grid;

  const startDrag = (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => {
    const element = event.currentTarget;
    const origin = { x: element.offsetLeft, y: element.offsetTop };
    const press = { x: event.clientX, y: event.clientY, isInteractive: isInteractiveTarget(event.target) };
    let last: Position | null = null;
    const isStarted = canvas.current?.startDrag(event, {
      onMove: ({ dx, dy }) => {
        last = { x: snap(origin.x + dx), y: snap(origin.y + dy) };
        setDragged({ domId: node.domId, position: last });
      },
      onEnd: (end) => {
        if (last) setPositions(viewId, { [node.domId]: last });
        setDragged(null);
        const isClick = Math.abs(end.clientX - press.x) + Math.abs(end.clientY - press.y) < CLICK_THRESHOLD_PX;
        if (isClick && !press.isInteractive) onCardClick?.(node);
      },
    });
    if (isStarted) setDragged({ domId: node.domId, position: null });
  };

  return { dragged, startDrag };
};
