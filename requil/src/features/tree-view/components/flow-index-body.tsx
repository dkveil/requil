import type { CSSProperties } from 'react';
import { cn } from '@shared/lib/cn';
import { TREE_CARD_MODES } from '@core/views/tree-view.schema';
import type { UseTreeViewStateResult } from '../hooks/use-tree-view-state';
import type { IndexEntry } from '../model/index-entries';
import { useTreeViewContext } from './tree-view-context';

type FlowIndexBodyProps = { state: UseTreeViewStateResult; isFull: boolean; entries: IndexEntry[] };

export const FlowIndexBody = ({ state, isFull, entries }: FlowIndexBodyProps) => {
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
      <div className="bp-list">
        <button data-focus="" aria-pressed={!state.focus} className="bp-all" onClick={() => actions.setFocus('')}>
          {labels.all}
        </button>
        {entries.map((entry) => (
          <button
            key={entry.key}
            data-focus={entry.anchor}
            aria-pressed={state.focus === entry.anchor}
            style={{ paddingLeft: entry.paddingLeft }}
            onClick={() => actions.setFocus(entry.anchor)}
          >
            {entry.label}
          </button>
        ))}
        {!!model.config.variant && (
          <>
            <h3>{labels.variantsLegend}</h3>
            <div className="bp-legend">
              {model.variantLegend.map((variant) => (
                <div key={variant.value} className={cn('bp-kind-chip', `bp-k-${variant.value}`)}>
                  {variant.label}
                </div>
              ))}
            </div>
          </>
        )}
        {!!model.config.group && (
          <>
            <h3>{labels.groupsLegend}</h3>
            <div className="bp-legend">
              {model.groups.map((group) => (
                <div key={group.id} className={cn('bp-app-chip', group.isOwn && 'bp-ours')} style={{ '--app': group.color } as CSSProperties}>
                  {group.name}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
};
