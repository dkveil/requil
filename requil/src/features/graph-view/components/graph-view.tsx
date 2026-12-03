import type { ViewProps } from '@core/model';
import { parseGraphConfig } from '@core/views';
import { GraphBoard } from './graph-board';

export const GraphView = ({ view }: ViewProps) => {
  const parsed = parseGraphConfig(view);
  if (!parsed.config) {
    return (
      <section className="bp-shell-message">
        <h2>{view.name}</h2>
        <p>Invalid board view configuration: {parsed.error}</p>
      </section>
    );
  }
  return <GraphBoard view={view} config={parsed.config} />;
};
