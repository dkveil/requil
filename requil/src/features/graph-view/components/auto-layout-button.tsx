import type { AutoLayoutConfig } from '@core/views';
import { Icon } from '@shared/components';

type AutoLayoutButtonProps = { settings: AutoLayoutConfig; onArrange: () => void };

const ARRANGE_ICON_SIZE_PX = 16;

export const AutoLayoutButton = ({ settings, onArrange }: AutoLayoutButtonProps) => (
  <button id="bp-auto-layout" className="bp-icon-button" title={settings.title || settings.label} aria-label={settings.label} onClick={onArrange}>
    <Icon name="arrange" size={ARRANGE_ICON_SIZE_PX} />
  </button>
);
