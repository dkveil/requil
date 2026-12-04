import type { ReactNode } from 'react';
import { Icon, type IconName } from '../icon';
import { formatZoom, ZOOM_IN_FACTOR, ZOOM_OUT_FACTOR, type CanvasController } from './create-canvas-controller';

type CanvasBarProps = { controller: CanvasController; children?: ReactNode };

type ZoomButtonProps = { id: string; title: string; icon: IconName; onClick: () => void };

const ZOOM_ICON_SIZE_PX = 16;

const ZoomButton = ({ id, title, icon, onClick }: ZoomButtonProps) => (
  <button id={id} className="bp-icon-button" title={title} aria-label={title} onClick={onClick}>
    <Icon name={icon} size={ZOOM_ICON_SIZE_PX} />
  </button>
);

export const CanvasBar = ({ controller, children }: CanvasBarProps) => (
  <div id="bp-bar">
    <ZoomButton id="bp-zoom-out" title="Zoom out" icon="minus" onClick={() => controller.zoomAtCenter(ZOOM_OUT_FACTOR)} />
    <span
      id="bp-zoom-value"
      ref={(element) => {
        controller.elements.zoomValue = element;
      }}
    >
      {formatZoom(controller.getView())}
    </span>
    <ZoomButton id="bp-zoom-in" title="Zoom in" icon="plus" onClick={() => controller.zoomAtCenter(ZOOM_IN_FACTOR)} />
    <ZoomButton id="bp-zoom-reset" title="Reset to 100% and origin" icon="reset" onClick={() => controller.reset()} />
    <ZoomButton id="bp-zoom-fit" title="Fit everything on screen" icon="fit" onClick={() => controller.fit()} />
    {children}
  </div>
);
