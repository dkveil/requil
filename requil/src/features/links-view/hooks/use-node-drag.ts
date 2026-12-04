import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { CLICK_THRESHOLD_PX, type CanvasApi } from '@shared/components';
import type { LayoutPoint } from '../model/force-layout';

type NodeDrag = { position: number; point: LayoutPoint };

type UseNodeDragParams = {
  canvas: RefObject<CanvasApi | null>;
  onClick: (position: number) => void;
  onDrop: (position: number, point: LayoutPoint) => void;
};

const roundPoint = (x: number, y: number): LayoutPoint => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

export const useNodeDrag = ({ canvas, onClick, onDrop }: UseNodeDragParams) => {
  const [drag, setDrag] = useState<NodeDrag | null>(null);

  const startDrag = (position: number, origin: LayoutPoint, event: ReactPointerEvent<Element>) => {
    const press = { x: event.clientX, y: event.clientY };
    let last: LayoutPoint | null = null;
    canvas.current?.startDrag(event, {
      onMove: ({ dx, dy }, move) => {
        if (Math.abs(move.clientX - press.x) + Math.abs(move.clientY - press.y) < CLICK_THRESHOLD_PX && !last) return;
        last = roundPoint(origin[0] + dx, origin[1] + dy);
        setDrag({ position, point: last });
      },
      onEnd: () => {
        setDrag(null);
        if (last) onDrop(position, last);
        else onClick(position);
      },
    });
  };

  return { drag, startDrag };
};
