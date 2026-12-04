import { useFloatingPanel } from '@features/floating-panels';
import { useLegendSpace } from '../hooks/use-legend-space';
import { LegendSections } from './legend-sections';
import { useTreeViewContext } from './tree-view-context';
import '../flow-legend.css';

type FlowLegendProps = { isOpen: boolean; reservesSpace: boolean };

const LEGEND_PANEL_ID = 'flow-legend';
const LEGEND_ID = 'bp-flow-legend';

export const FlowLegend = ({ isOpen, reservesSpace }: FlowLegendProps) => {
  const { model, actions } = useTreeViewContext();
  const { panelRef, handleProps } = useFloatingPanel(LEGEND_PANEL_ID);
  const hasLegend = !!model.config.variant || !!model.config.group;
  useLegendSpace(LEGEND_ID, hasLegend && reservesSpace);
  if (!hasLegend) return null;
  return (
    <aside id={LEGEND_ID} aria-labelledby="bp-flow-legend-title" ref={panelRef}>
      <header>
        <h2 id="bp-flow-legend-title">
          <button id="bp-flow-legend-toggle" aria-expanded={isOpen} onClick={actions.toggleLegend} {...handleProps}>
            {model.config.labels.legend}
          </button>
        </h2>
      </header>
      {isOpen && (
        <div className="bp-legend-body">
          <LegendSections />
        </div>
      )}
    </aside>
  );
};
