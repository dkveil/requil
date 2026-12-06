import { useFloatingPanel } from '@features/floating-panels';
import { LegendIsland } from '@shared/components';
import { useLegendSpace } from '../hooks/use-legend-space';
import { LegendSections } from './legend-sections';
import { useTreeViewContext } from './tree-view-context';
import '../flow-legend.css';

type FlowLegendProps = { isOpen: boolean };

const LEGEND_PANEL_ID = 'flow-legend';
const LEGEND_ID = 'bp-flow-legend';

export const FlowLegend = ({ isOpen }: FlowLegendProps) => {
  const { model, actions, marks } = useTreeViewContext();
  const { panelRef, handleProps } = useFloatingPanel(LEGEND_PANEL_ID);
  const hasLegend = !!model.config.variant || !!model.config.group || (marks.isOn && !!model.bundle.concepts.length) || model.everyNode.some((node) => !!model.ownTemporaryOf(node));
  useLegendSpace(LEGEND_ID, hasLegend);
  if (!hasLegend) return null;
  return (
    <LegendIsland id={LEGEND_ID} title={model.config.labels.legend} isOpen={isOpen} onToggle={actions.toggleLegend} panelRef={panelRef} handleProps={handleProps}>
      <LegendSections />
    </LegendIsland>
  );
};
