import { useMemo } from 'react';
import { useFloatingPanel } from '@features/floating-panels';
import type { UseTreeViewStateResult } from '../hooks/use-tree-view-state';
import { buildIndexEntries } from '../model/index-entries';
import { FlowIndexBody } from './flow-index-body';
import { useTreeViewContext } from './tree-view-context';
import '../flow-index.css';

type FlowIndexProps = { state: UseTreeViewStateResult; isFull: boolean; hasLegend: boolean };

const INDEX_PANEL_ID = 'flow-index';

export const FlowIndex = ({ state, isFull, hasLegend }: FlowIndexProps) => {
  const { model, actions } = useTreeViewContext();
  const { panelRef, handleProps } = useFloatingPanel(INDEX_PANEL_ID);
  const entries = useMemo(
    () =>
      buildIndexEntries({
        roots: model.shownRoots,
        visibleChildren: model.shownChildren,
        indexOf: model.indexLabel,
        anchorOf: model.anchorOf,
        layout: model.config.index,
      }),
    [model],
  );
  return (
    <aside id="bp-flow-index" ref={panelRef}>
      <button id="bp-flow-index-toggle" aria-expanded={state.indexOpen} onClick={actions.toggleIndex} {...handleProps}>
        {model.config.labels.index}
        <span>{entries.length}</span>
      </button>
      {state.indexOpen && <FlowIndexBody state={state} isFull={isFull} hasLegend={hasLegend} entries={entries} />}
    </aside>
  );
};
