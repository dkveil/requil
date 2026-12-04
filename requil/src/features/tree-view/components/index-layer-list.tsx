import { useMemo } from 'react';
import type { IndexEntry } from '../model/index-entries';
import { entryLayers, type FocusBounds } from '../model/index-layers';
import { IndexLayerRow } from './index-layer-row';
import { useTreeViewContext } from './tree-view-context';

type IndexLayerListProps = { spotlight: string; hidden: string[]; entries: IndexEntry[]; bounds: FocusBounds; wideFocus: boolean };

export const IndexLayerList = ({ spotlight, hidden, entries, bounds, wideFocus }: IndexLayerListProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const hasHidden = entries.some((entry) => hiddenSet.has(entry.id));
  return (
    <>
      <div className="bp-index-row bp-all-row">
        <button data-focus="" aria-pressed={!spotlight} className="bp-all" onClick={actions.clearSpotlight}>
          {labels.all}
        </button>
        {hasHidden && (
          <button className="bp-show-all" onClick={actions.showAll}>
            {labels.showAll}
          </button>
        )}
      </div>
      {entries.map((entry) => (
        <IndexLayerRow key={entry.key} entry={entry} layers={entryLayers(entry, spotlight, hiddenSet, bounds)} wideFocus={wideFocus} />
      ))}
    </>
  );
};
