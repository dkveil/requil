import { useMemo } from 'react';
import type { UseTreeViewStateResult } from '../hooks/use-tree-view-state';
import { buildIndexEntries } from '../model/index-entries';
import { FlowIndexBody } from './flow-index-body';
import { useTreeViewContext } from './tree-view-context';

type FlowIndexProps = { state: UseTreeViewStateResult; isFull: boolean };

export const FlowIndex = ({ state, isFull }: FlowIndexProps) => {
  const { model, actions } = useTreeViewContext();
  const entries = useMemo(
    () =>
      buildIndexEntries({
        roots: model.allRoots,
        visibleChildren: model.visibleChildren,
        indexOf: model.indexLabel,
        anchorOf: model.anchorOf,
        layout: model.config.index,
      }),
    [model],
  );
  return (
    <aside id="bp-flow-index">
      <button id="bp-flow-index-toggle" aria-expanded={state.indexOpen} onClick={actions.toggleIndex}>
        {model.config.labels.index}
        <span>{entries.length}</span>
      </button>
      {state.indexOpen && <FlowIndexBody state={state} isFull={isFull} entries={entries} />}
    </aside>
  );
};
