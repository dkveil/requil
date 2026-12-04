import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import {
  CLICK_THRESHOLD_PX,
  PANNING_CLASS,
  WHEEL_DELTA_LIMIT_PX,
  WHEEL_ZOOM_SENSITIVITY,
} from './canvas.constants';
import type { CanvasPressHandler } from './canvas.types';
import { ZOOM_IN_FACTOR, ZOOM_OUT_FACTOR, type CanvasController } from './create-canvas-controller';

type Press = { target: Element; x: number; y: number };

type ViewportHandlers = {
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerCancel: (event: ReactPointerEvent<HTMLDivElement>) => void;
};

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement && (TYPING_TAGS.has(target.tagName) || target.isContentEditable);

const useWheel = (controller: CanvasController) => {
  useEffect(() => {
    const viewport = controller.elements.viewport;
    if (!viewport) return;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const view = controller.getView();
      if (event.ctrlKey || event.metaKey) {
        const delta = Math.max(-WHEEL_DELTA_LIMIT_PX, Math.min(WHEEL_DELTA_LIMIT_PX, event.deltaY));
        controller.zoomAt(event.clientX, event.clientY, view.z * Math.exp(-delta * WHEEL_ZOOM_SENSITIVITY));
        return;
      }
      controller.setView({ x: view.x - event.deltaX, y: view.y - event.deltaY });
    };
    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, [controller]);
};

const useZoomKeys = (controller: CanvasController) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if (event.key === '+' || event.key === '=') controller.zoomAtCenter(ZOOM_IN_FACTOR);
      else if (event.key === '-') controller.zoomAtCenter(ZOOM_OUT_FACTOR);
      else if (event.key === '0') controller.reset();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [controller]);
};

export const useCanvasEvents = (controller: CanvasController, onPress?: CanvasPressHandler): ViewportHandlers => {
  const press = useRef<Press | null>(null);
  const pressHandler = useRef(onPress);
  pressHandler.current = onPress;
  useWheel(controller);
  useZoomKeys(controller);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.button !== 1) return;
    if (controller.isClaimed(event.nativeEvent)) return;
    controller.stopAnimation();
    press.current = event.button === 0 && event.target instanceof Element ? { target: event.target, x: event.clientX, y: event.clientY } : null;
    if (!controller.gesture) {
      const view = controller.getView();
      controller.gesture = { type: 'pan', startX: event.clientX, startY: event.clientY, viewX: view.x, viewY: view.y };
      event.currentTarget.classList.add(PANNING_CLASS);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const gesture = controller.gesture;
    if (!gesture) return;
    if (gesture.type === 'drag') {
      const { z } = controller.getView();
      gesture.handlers.onMove({ dx: (event.clientX - gesture.startX) / z, dy: (event.clientY - gesture.startY) / z }, event.nativeEvent);
      return;
    }
    controller.setView({ x: gesture.viewX + event.clientX - gesture.startX, y: gesture.viewY + event.clientY - gesture.startY });
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pressed = press.current;
    press.current = null;
    if (pressed && Math.abs(event.clientX - pressed.x) + Math.abs(event.clientY - pressed.y) < CLICK_THRESHOLD_PX) {
      pressHandler.current?.(pressed.target, event.nativeEvent);
    }
    const gesture = controller.gesture;
    controller.gesture = null;
    if (gesture?.type === 'drag') gesture.handlers.onEnd?.(event.nativeEvent);
    event.currentTarget.classList.remove(PANNING_CLASS);
  };

  return { onPointerDown, onPointerMove, onPointerUp: endPointer, onPointerCancel: endPointer };
};
