import type { AutoLayoutConfig } from '@core/views';

type AutoLayoutButtonProps = { settings: AutoLayoutConfig; onArrange: () => void };

export const AutoLayoutButton = ({ settings, onArrange }: AutoLayoutButtonProps) => (
  <button id="bp-auto-layout" title={settings.title} onClick={onArrange}>
    {settings.label}
  </button>
);
