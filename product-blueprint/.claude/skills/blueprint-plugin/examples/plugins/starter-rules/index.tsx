import type { BlueprintPlugin, RendererProps, ViewProps } from '@core/model';
import { importers, rules } from './rules';
import './starter-rules.css';

const readName = (value: unknown) => (value && typeof value === 'object' && 'name' in value ? String(value.name) : '');

const ScreenBadge = ({ value, options }: RendererProps) => (
  <div className="starter-badge">
    {readName(value)}
    {options?.suffix ? ` ${String(options.suffix)}` : null}
  </div>
);

const ScreenCount = ({ view, context }: ViewProps) => {
  const screens = context.engine.effective(context.switchState, 'screen');
  return (
    <section className="starter-count">
      <h1>{view.name}</h1>
      <ul>
        {screens.map((screen) => (
          <li key={screen.id}>
            <button type="button" onClick={() => context.showDetails({ kind: 'screen', id: screen.id })}>
              {readName(screen.data)}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const plugin = {
  id: 'starter-rules',
  renderers: { 'screen-badge': ScreenBadge },
  views: { 'screen-count': ScreenCount },
  rules,
  importers,
} satisfies BlueprintPlugin;
