import type { PointerEvent as ReactPointerEvent } from 'react';

export type CanvasView = { x: number; y: number; z: number };

export type FitOptions = { selector: string; padLeft?: number; padRight?: number; maxZoom?: number; animate?: boolean };

export type CenterOnOptions = {
  x: number;
  y: number;
  width?: number;
  zoom?: number;
  minZoom?: number;
  screenX?: number;
  screenY?: number;
};

export type DragDelta = { dx: number; dy: number };

export type DragHandlers = {
  onMove: (delta: DragDelta, event: PointerEvent) => void;
  onEnd?: (event: PointerEvent) => void;
};

export type CanvasPointerEvent = ReactPointerEvent | PointerEvent;

export type CanvasPressHandler = (target: Element, event: PointerEvent) => void;

export type CanvasApi = {
  getView: () => CanvasView;
  setView: (view: Partial<CanvasView>) => void;
  zoomAt: (clientX: number, clientY: number, zoom: number) => void;
  zoomAtCenter: (factor: number) => void;
  reset: () => void;
  fit: (options?: FitOptions) => void;
  centerOn: (options: CenterOnOptions) => void;
  toWorld: (clientX: number, clientY: number) => { x: number; y: number };
  startDrag: (event: CanvasPointerEvent, handlers: DragHandlers) => boolean;
  claimPointer: (event: CanvasPointerEvent) => void;
  getWorld: () => HTMLDivElement | null;
  onViewChange: (listener: (view: CanvasView) => void) => () => void;
};
