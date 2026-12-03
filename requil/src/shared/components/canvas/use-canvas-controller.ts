import { useImperativeHandle, useLayoutEffect, useState, type Ref } from 'react';
import { releaseActiveCanvas, setActiveCanvas } from './canvas-memory';
import type { CanvasApi, CanvasView, FitOptions } from './canvas.types';
import { createCanvasController, type CanvasController } from './create-canvas-controller';

type UseCanvasControllerParams = {
  viewKey: string;
  home: CanvasView;
  fit?: FitOptions | (() => FitOptions);
  ref?: Ref<CanvasApi>;
};

export const useCanvasController = ({ viewKey, home, fit, ref }: UseCanvasControllerParams): CanvasController => {
  const [controller] = useState(() => createCanvasController(viewKey, home));
  useImperativeHandle(ref, () => controller, [controller]);

  useLayoutEffect(() => {
    if (fit) controller.setDefaultFit(typeof fit === 'function' ? fit : () => fit);
  }, [controller, fit]);

  useLayoutEffect(() => {
    setActiveCanvas(viewKey);
    controller.apply();
    return () => releaseActiveCanvas(viewKey);
  }, [controller, viewKey]);

  return controller;
};
