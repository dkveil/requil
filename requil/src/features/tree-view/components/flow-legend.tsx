import { useFloatingPanel } from '@features/floating-panels';
import { LegendSections } from './legend-sections';
import { useTreeViewContext } from './tree-view-context';
import '../flow-legend.css';

const LEGEND_PANEL_ID = 'flow-legend';
const LEGEND_TITLE = 'Legend';

export const FlowLegend = () => {
  const { model } = useTreeViewContext();
  const { panelRef, handleProps } = useFloatingPanel(LEGEND_PANEL_ID);
  if (!model.config.variant && !model.config.group) return null;
  return (
    <aside id="bp-flow-legend" aria-labelledby="bp-flow-legend-title" ref={panelRef}>
      <header {...handleProps}>
        <h2 id="bp-flow-legend-title">{LEGEND_TITLE}</h2>
      </header>
      <div className="bp-legend-body">
        <LegendSections />
      </div>
    </aside>
  );
};
