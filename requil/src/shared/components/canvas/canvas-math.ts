import {
  CENTER_DEFAULT_SCREEN_Y_PX,
  FIT_DEFAULT_PAD_PX,
  FIT_MIN_TOP_PX,
  FIT_VERTICAL_RESERVE_PX,
  MAX_ZOOM,
  MIN_ZOOM,
} from './canvas.constants';
import type { CanvasView, CenterOnOptions } from './canvas.types';

type Viewport = { width: number; height: number };

type FitBoundsParams = { view: CanvasView; rects: DOMRect[]; viewport: Viewport; padLeft?: number; padRight?: number };

export const clampZoom = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

export const zoomAtPoint = (view: CanvasView, clientX: number, clientY: number, nextZoom: number): CanvasView => {
  const z = clampZoom(nextZoom);
  return {
    x: clientX - ((clientX - view.x) * z) / view.z,
    y: clientY - ((clientY - view.y) * z) / view.z,
    z,
  };
};

export const fitBounds = ({ view, rects, viewport, padLeft = FIT_DEFAULT_PAD_PX, padRight = FIT_DEFAULT_PAD_PX }: FitBoundsParams): CanvasView => {
  const toWorld = (value: number, offset: number) => (value - offset) / view.z;
  const left = Math.min(...rects.map((rect) => toWorld(rect.left, view.x)));
  const top = Math.min(...rects.map((rect) => toWorld(rect.top, view.y)));
  const right = Math.max(...rects.map((rect) => toWorld(rect.right, view.x)));
  const bottom = Math.max(...rects.map((rect) => toWorld(rect.bottom, view.y)));
  const room = viewport.width - padLeft - padRight;
  const z = Math.max(MIN_ZOOM, Math.min(1, room / (right - left), (viewport.height - FIT_VERTICAL_RESERVE_PX) / (bottom - top)));
  return {
    z,
    x: padLeft + Math.max(0, (room - (right - left) * z) / 2) - left * z,
    y: Math.max(FIT_MIN_TOP_PX, (viewport.height - (bottom - top) * z) / 2) - top * z,
  };
};

export const centerOnPoint = (view: CanvasView, viewport: Viewport, options: CenterOnOptions): CanvasView => {
  const { x, y, width = 0, zoom, minZoom, screenX, screenY = CENTER_DEFAULT_SCREEN_Y_PX } = options;
  const z = clampZoom(zoom ?? (minZoom != null ? Math.max(view.z, minZoom) : view.z));
  return {
    z,
    x: screenX != null ? screenX - x * z : viewport.width / 2 - (x + width / 2) * z,
    y: screenY - y * z,
  };
};
