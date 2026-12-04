import { GRID_SIZE } from '@shared/constants/grid';
import {
  DEFAULT_FIT_SELECTOR,
  LOW_ZOOM_GRID_MULTIPLIER,
  LOW_ZOOM_THRESHOLD,
  REDUCED_MOTION_QUERY,
  VIEW_ANIMATION_MS,
  ZOOM_STEP_FACTOR,
} from './canvas.constants';
import { centerOnPoint, clampZoom, easeOutCubic, fitBounds, interpolateView, zoomAtPoint } from './canvas-math';
import { getRememberedView, rememberView } from './canvas-memory';
import type { CanvasApi, CanvasPointerEvent, CanvasView, DragHandlers, FitOptions } from './canvas.types';

export type CanvasElements = {
  viewport: HTMLDivElement | null;
  world: HTMLDivElement | null;
  zoomValue: HTMLSpanElement | null;
};

export type CanvasGesture =
  | { type: 'pan'; startX: number; startY: number; viewX: number; viewY: number }
  | { type: 'drag'; startX: number; startY: number; handlers: DragHandlers };

export type CanvasController = CanvasApi & {
  elements: CanvasElements;
  apply: () => void;
  gesture: CanvasGesture | null;
  isClaimed: (event: Event) => boolean;
  defaultFit: () => FitOptions;
  setDefaultFit: (resolve: () => FitOptions) => void;
  stopAnimation: () => void;
};

const nativeOf = (event: CanvasPointerEvent): PointerEvent => ('nativeEvent' in event ? event.nativeEvent : event);

const windowSize = () => ({ width: window.innerWidth, height: window.innerHeight });

const prefersReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;

export const formatZoom = (view: CanvasView) => `${Math.round(view.z * 100)}%`;

export const createCanvasController = (viewKey: string, home: CanvasView): CanvasController => {
  let view: CanvasView = getRememberedView(viewKey) ?? { ...home };
  let resolveDefaultFit = (): FitOptions => ({ selector: DEFAULT_FIT_SELECTOR });
  const claimed = new WeakSet<Event>();
  const elements: CanvasElements = { viewport: null, world: null, zoomValue: null };
  const viewListeners = new Set<(next: CanvasView) => void>();

  const apply = () => {
    rememberView(viewKey, view);
    const { viewport, world, zoomValue } = elements;
    if (world) world.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.z})`;
    if (viewport) {
      const step = GRID_SIZE * view.z * (view.z < LOW_ZOOM_THRESHOLD ? LOW_ZOOM_GRID_MULTIPLIER : 1);
      viewport.style.backgroundSize = `${step}px ${step}px`;
      viewport.style.backgroundPosition = `${view.x}px ${view.y}px`;
    }
    if (zoomValue) zoomValue.textContent = formatZoom(view);
    viewListeners.forEach((listener) => listener(view));
  };

  let frame = 0;

  const stopAnimation = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  };

  const update = (next: CanvasView) => {
    stopAnimation();
    view = next;
    apply();
  };

  const animateTo = (target: CanvasView) => {
    if (prefersReducedMotion()) return update(target);
    stopAnimation();
    const from = view;
    const viewport = windowSize();
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / VIEW_ANIMATION_MS);
      view = progress < 1 ? interpolateView(from, target, easeOutCubic(progress), viewport) : target;
      apply();
      frame = progress < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  };

  const zoomAt = (clientX: number, clientY: number, zoom: number) => update(zoomAtPoint(view, clientX, clientY, zoom));

  const fit = (options?: FitOptions) => {
    const { selector, padLeft, padRight, maxZoom, animate } = options ?? resolveDefaultFit();
    const items = elements.world ? [...elements.world.querySelectorAll(selector)] : [];
    if (!items.length) return;
    const target = fitBounds({ view, rects: items.map((item) => item.getBoundingClientRect()), viewport: windowSize(), padLeft, padRight, maxZoom });
    if (animate) animateTo(target);
    else update(target);
  };

  const startDrag = (event: CanvasPointerEvent, handlers: DragHandlers) => {
    if (event.button !== 0) return false;
    controller.gesture = { type: 'drag', startX: event.clientX, startY: event.clientY, handlers };
    return true;
  };

  const controller: CanvasController = {
    elements,
    apply,
    gesture: null,
    getView: () => ({ ...view }),
    setView: (patch) => update({ ...view, ...patch, z: clampZoom(patch.z ?? view.z) }),
    zoomAt,
    zoomAtCenter: (factor) => zoomAt(window.innerWidth / 2, window.innerHeight / 2, view.z * factor),
    reset: () => update({ ...home }),
    fit,
    centerOn: (options) => update(centerOnPoint(view, windowSize(), options)),
    toWorld: (clientX, clientY) => ({ x: (clientX - view.x) / view.z, y: (clientY - view.y) / view.z }),
    startDrag,
    claimPointer: (event) => {
      claimed.add(nativeOf(event));
    },
    isClaimed: (event) => claimed.has(event),
    getWorld: () => elements.world,
    onViewChange: (listener) => {
      viewListeners.add(listener);
      listener(view);
      return () => {
        viewListeners.delete(listener);
      };
    },
    defaultFit: () => resolveDefaultFit(),
    setDefaultFit: (resolve) => {
      resolveDefaultFit = resolve;
    },
    stopAnimation,
  };
  return controller;
};

export const ZOOM_IN_FACTOR = ZOOM_STEP_FACTOR;
export const ZOOM_OUT_FACTOR = 1 / ZOOM_STEP_FACTOR;
