import type { MouseEvent as ReactMouseEvent, ReactNode, Ref } from 'react';
import { CanvasBar } from './canvas-bar';
import { CanvasContext } from './canvas-context';
import type { CanvasApi, CanvasPressHandler, CanvasView, FitOptions } from './canvas.types';
import { useCanvasController } from './use-canvas-controller';
import { useCanvasEvents } from './use-canvas-events';

type CanvasProps = {
  viewKey: string;
  home: CanvasView;
  children?: ReactNode;
  overlay?: ReactNode;
  toolbar?: ReactNode;
  fit?: FitOptions | (() => FitOptions);
  onPress?: CanvasPressHandler;
  onDoubleClick?: (event: ReactMouseEvent<HTMLDivElement>) => void;
  ref?: Ref<CanvasApi>;
};

export const Canvas = ({ viewKey, home, children, overlay, toolbar, fit, onPress, onDoubleClick, ref }: CanvasProps) => {
  const controller = useCanvasController({ viewKey, home, fit, ref });
  const handlers = useCanvasEvents(controller, onPress);
  return (
    <CanvasContext value={controller}>
      <div
        id="bp-viewport"
        ref={(element) => {
          controller.elements.viewport = element;
        }}
        onDoubleClick={onDoubleClick}
        {...handlers}
      >
        <div
          id="bp-world"
          ref={(element) => {
            controller.elements.world = element;
          }}
        >
          {children}
        </div>
      </div>
      {overlay}
      <CanvasBar controller={controller}>{toolbar}</CanvasBar>
    </CanvasContext>
  );
};
