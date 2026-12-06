import { useMemo } from 'react';
import { useFloatingPanel } from '@features/floating-panels';
import type { UseTreeViewStateResult } from '../hooks/use-tree-view-state';
import { buildIndexEntries } from '../model/index-entries';
import type { FocusBounds } from '../model/index-layers';
import { FlowIndexBody } from './flow-index-body';
import { useTreeViewContext } from './tree-view-context';
import '../flow-index.css';

type FlowIndexProps = { state: UseTreeViewStateResult; isFull: boolean; bounds: FocusBounds };

const INDEX_PANEL_ID = 'flow-index';

export const FlowIndex = ({ state, isFull, bounds }: FlowIndexProps) => {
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
        isScopeStart: model.config.scope ? model.isScopeStart : undefined,
      }),
    [model],
  );
  return (
    <aside id="bp-flow-index" ref={panelRef}>
      <button id="bp-flow-index-toggle" aria-expanded={state.indexOpen} onClick={actions.toggleIndex} {...handleProps}>
        {model.config.labels.index}
        <span>{entries.length}</span>
      </button>
      {state.indexOpen && (
        <div id="bp-flow-index-body">
          <FlowIndexBody state={state} isFull={isFull} entries={entries} bounds={bounds} />
        </div>
      )}
    </aside>
  );
};
