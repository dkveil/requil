import { TREE_CARD_MODES } from '@core/views/tree-view.schema';
import type { UseTreeViewStateResult } from '../hooks/use-tree-view-state';
import type { IndexEntry } from '../model/index-entries';
import type { FocusBounds } from '../model/index-layers';
import { IndexLayerList } from './index-layer-list';
import { useTreeViewContext } from './tree-view-context';

type FlowIndexBodyProps = { state: UseTreeViewStateResult; isFull: boolean; entries: IndexEntry[]; bounds: FocusBounds };

export const FlowIndexBody = ({ state, isFull, entries, bounds }: FlowIndexBodyProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  return (
    <>
      <div className="bp-option bp-modes">
        <span>{labels.modesTitle}</span>
        <div className="bp-segments" role="radiogroup" aria-label={labels.modesAria}>
          {TREE_CARD_MODES.map((mode) => (
            <button key={mode} role="radio" data-mode={mode} aria-checked={state.cardMode === mode} onClick={() => actions.setMode(mode)}>
              {labels.modes[mode]}
            </button>
          ))}
        </div>
      </div>
      {!!model.config.anchors?.goto && (
        <label className="bp-option">
          <input type="checkbox" id="bp-toggle-join" checked={state.joinPaths} onChange={actions.toggleJoinPaths} />
          {labels.joinPaths}
        </label>
      )}
      {!!model.config.screen && (
        <label className="bp-option">
          <input
            type="checkbox"
            id="bp-toggle-screens"
            checked={state.showThumbs}
            disabled={isFull}
            onChange={(event) => actions.setShowThumbs(event.target.checked)}
          />
          {labels.thumbs}
        </label>
      )}
      {!!model.bundle.concepts.length && (
        <label className="bp-option">
          <input type="checkbox" id="bp-toggle-plans" checked={state.planMarks} onChange={actions.togglePlanMarks} />
          {labels.planMarks}
        </label>
      )}
      {(model.hasStates || !!model.bundle.concepts.length) && (
        <label className="bp-option">
          <input type="checkbox" id="bp-toggle-unbuilt" checked={state.dimUnbuilt} onChange={actions.toggleDimUnbuilt} />
          {labels.dimUnbuilt}
        </label>
      )}
      <div className="bp-list">
        <IndexLayerList spotlight={state.spotlight} hidden={state.hidden} entries={entries} bounds={bounds} wideFocus={state.wideFocus} />
      </div>
    </>
  );
};
