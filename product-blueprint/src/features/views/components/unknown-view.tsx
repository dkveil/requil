import type { ViewProps } from '@core/model';

export const UnknownView = ({ view }: ViewProps) => (
  <section className="bp-shell-message" data-bp-unknown-view={view.type}>
    <h2>{view.name}</h2>
    <p>
      Unknown view type <code>{view.type}</code>. The type must be built in or provided by a project plugin.
    </p>
  </section>
);
