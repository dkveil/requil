import { useCallback, useRef, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefCallback } from 'react';
import { clearPanelPlacement, DRAGGING_ATTRIBUTE, placePanel, type PanelPosition } from './panel-placement';
import { startPanelDrag } from './start-panel-drag';

const CONTROL_SELECTOR = 'button, a[href], input, select, textarea, label, summary, [role="button"], [contenteditable="true"]';

type UseDraggablePanelOptions = {
  panelId: string;
  position: PanelPosition | null;
  onPositionChange: (panelId: string, position: PanelPosition | null) => void;
};

export type DragHandleProps = {
  'data-bp-drag-handle': string;
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  onDoubleClick: (event: ReactMouseEvent<HTMLElement>) => void;
};

export type DraggablePanel = {
  panelRef: RefCallback<HTMLElement>;
  handleProps: DragHandleProps;
};

const isOnNestedControl = (target: EventTarget, handle: HTMLElement) => {
  if (!(target instanceof Element)) return false;
  const control = target.closest(CONTROL_SELECTOR);
  return !!control && control !== handle && handle.contains(control);
};

export const useDraggablePanel = ({ panelId, position, onPositionChange }: UseDraggablePanelOptions): DraggablePanel => {
  const panelElement = useRef<HTMLElement | null>(null);
  const x = position?.x ?? null;
  const y = position?.y ?? null;

  const panelRef = useCallback<RefCallback<HTMLElement>>(
    (panel) => {
      panelElement.current = panel;
      if (!panel) return;
      if (x == null || y == null) {
        clearPanelPlacement(panel);
        return;
      }
      const place = () => {
        if (!panel.hasAttribute(DRAGGING_ATTRIBUTE)) placePanel(panel, { x, y });
      };
      place();
      const observer = new ResizeObserver(place);
      observer.observe(panel);
      window.addEventListener('resize', place);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', place);
        panelElement.current = null;
      };
    },
    [x, y],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const panel = panelElement.current;
    const handle = event.currentTarget;
    if (!panel || event.button !== 0 || isOnNestedControl(event.target, handle)) return;
    startPanelDrag({ panel, handle, pointer: event.nativeEvent, onDrop: (dropped) => onPositionChange(panelId, dropped) });
  };

  const handleDoubleClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (x == null || isOnNestedControl(event.target, event.currentTarget)) return;
    onPositionChange(panelId, null);
  };

  return {
    panelRef,
    handleProps: { 'data-bp-drag-handle': panelId, onPointerDown: handlePointerDown, onDoubleClick: handleDoubleClick },
  };
};
