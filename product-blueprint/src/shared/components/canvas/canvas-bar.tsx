import type { ReactNode } from 'react';
import { formatZoom, ZOOM_IN_FACTOR, ZOOM_OUT_FACTOR, type CanvasController } from './create-canvas-controller';

type CanvasBarProps = { controller: CanvasController; children?: ReactNode };

export const CanvasBar = ({ controller, children }: CanvasBarProps) => (
  <div id="bp-bar">
    <button id="bp-zoom-out" title="Zoom out" onClick={() => controller.zoomAtCenter(ZOOM_OUT_FACTOR)}>
      -
    </button>
    <span
      id="bp-zoom-value"
      ref={(element) => {
        controller.elements.zoomValue = element;
      }}
    >
      {formatZoom(controller.getView())}
    </span>
    <button id="bp-zoom-in" title="Zoom in" onClick={() => controller.zoomAtCenter(ZOOM_IN_FACTOR)}>
      +
    </button>
    <button id="bp-zoom-reset" title="Reset to 100% and origin" onClick={() => controller.reset()}>
      Reset
    </button>
    <button id="bp-zoom-fit" title="Fit everything on screen" onClick={() => controller.fit()}>
      Fit
    </button>
    {children}
  </div>
);
