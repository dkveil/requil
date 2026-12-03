import { DRAGGING_ATTRIBUTE, placePanel, type PanelPosition } from './panel-placement';

const DRAG_THRESHOLD_PX = 4;

type PanelDragInput = {
  panel: HTMLElement;
  handle: HTMLElement;
  pointer: PointerEvent;
  onDrop: (position: PanelPosition) => void;
};

const swallowNextClick = () => {
  const swallow = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener('click', swallow, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
};

export const startPanelDrag = ({ panel, handle, pointer, onDrop }: PanelDragInput) => {
  const rect = panel.getBoundingClientRect();
  const grab = { x: pointer.clientX - rect.left, y: pointer.clientY - rect.top };
  let placed: PanelPosition | null = null;

  const stopListening = () => {
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleEnd);
    window.removeEventListener('pointercancel', handleEnd);
  };

  const handleEnd = (event: PointerEvent) => {
    if (event.pointerId !== pointer.pointerId) return;
    stopListening();
    if (!placed) return;
    panel.removeAttribute(DRAGGING_ATTRIBUTE);
    if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    swallowNextClick();
    onDrop(placed);
  };

  const handleMove = (event: PointerEvent) => {
    if (event.pointerId !== pointer.pointerId) return;
    if (!event.buttons) {
      handleEnd(event);
      return;
    }
    if (!placed) {
      if (Math.abs(event.clientX - pointer.clientX) + Math.abs(event.clientY - pointer.clientY) < DRAG_THRESHOLD_PX) return;
      handle.setPointerCapture(event.pointerId);
      panel.setAttribute(DRAGGING_ATTRIBUTE, '');
    }
    placed = placePanel(panel, { x: event.clientX - grab.x, y: event.clientY - grab.y });
  };

  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleEnd);
  window.addEventListener('pointercancel', handleEnd);
};
