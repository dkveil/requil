import type { CanvasView } from './canvas.types';

const rememberedViews = new Map<string, CanvasView>();
let activeViewKey: string | null = null;

export const getRememberedView = (viewKey: string): CanvasView | null => {
  const view = rememberedViews.get(viewKey);
  return view ? { ...view } : null;
};

export const rememberView = (viewKey: string, view: CanvasView) => {
  rememberedViews.set(viewKey, { ...view });
};

export const setActiveCanvas = (viewKey: string | null) => {
  activeViewKey = viewKey;
};

export const releaseActiveCanvas = (viewKey: string) => {
  if (activeViewKey === viewKey) activeViewKey = null;
};

export const getActiveCanvasView = (): CanvasView | null => (activeViewKey ? getRememberedView(activeViewKey) : null);

export const clearCanvasMemory = () => {
  rememberedViews.clear();
};
