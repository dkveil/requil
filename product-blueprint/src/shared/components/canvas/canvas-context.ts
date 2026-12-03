import { createContext, useContext } from 'react';
import type { CanvasApi } from './canvas.types';

export const CanvasContext = createContext<CanvasApi | null>(null);

export const useCanvas = (): CanvasApi => {
  const api = useContext(CanvasContext);
  if (!api) throw new Error('useCanvas: component must be inside <Canvas>');
  return api;
};
