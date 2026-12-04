import type { ReactNode } from 'react';
import { useReferenceMode } from '@shared/lib/theme';
import { Icon, type IconName } from '../icon';
import { formatZoom, ZOOM_IN_FACTOR, ZOOM_OUT_FACTOR, type CanvasController } from './create-canvas-controller';

type CanvasBarProps = { controller: CanvasController; children?: ReactNode };

type ZoomButtonProps = { id: string; title: string; text: string; icon: IconName; isReference: boolean; onClick: () => void };

const ZOOM_ICON_SIZE_PX = 16;

const ZoomButton = ({ id, title, text, icon, isReference, onClick }: ZoomButtonProps) =>
  isReference ? (
    <button id={id} title={title} onClick={onClick}>
      {text}
    </button>
  ) : (
    <button id={id} className="bp-icon-button" title={title} aria-label={title} onClick={onClick}>
      <Icon name={icon} size={ZOOM_ICON_SIZE_PX} />
    </button>
  );

export const CanvasBar = ({ controller, children }: CanvasBarProps) => {
  const isReference = useReferenceMode();
  return (
    <div id="bp-bar">
      <ZoomButton id="bp-zoom-out" title="Zoom out" text="-" icon="minus" isReference={isReference} onClick={() => controller.zoomAtCenter(ZOOM_OUT_FACTOR)} />
      <span
        id="bp-zoom-value"
        ref={(element) => {
          controller.elements.zoomValue = element;
        }}
      >
        {formatZoom(controller.getView())}
      </span>
      <ZoomButton id="bp-zoom-in" title="Zoom in" text="+" icon="plus" isReference={isReference} onClick={() => controller.zoomAtCenter(ZOOM_IN_FACTOR)} />
      <ZoomButton id="bp-zoom-reset" title="Reset to 100% and origin" text="Reset" icon="reset" isReference={isReference} onClick={() => controller.reset()} />
      <ZoomButton id="bp-zoom-fit" title="Fit everything on screen" text="Fit" icon="fit" isReference={isReference} onClick={() => controller.fit()} />
      {children}
    </div>
  );
};
