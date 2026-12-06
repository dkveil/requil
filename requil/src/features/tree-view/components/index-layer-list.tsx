import { useMemo } from 'react';
import { useRowOverlay } from '../hooks/use-row-overlay';
import type { IndexEntry } from '../model/index-entries';
import { entryLayers, type FocusBounds } from '../model/index-layers';
import { AddPathButton } from './add-path-button';
import { FocusPlan } from './focus-plan';
import { IndexLayerRow } from './index-layer-row';
import { IndexRowOverlays } from './index-row-overlays';
import { useTreeViewContext } from './tree-view-context';

type IndexLayerListProps = { spotlight: string; hidden: string[]; entries: IndexEntry[]; bounds: FocusBounds; wideFocus: boolean };

export const IndexLayerList = ({ spotlight, hidden, entries, bounds, wideFocus }: IndexLayerListProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  const overlays = useRowOverlay();
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);
  const hasHidden = entries.some((entry) => hiddenSet.has(entry.id));
  const menuEntry = overlays.overlay?.name === 'menu' ? overlays.overlay.entryId : '';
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
      <FocusPlan entryId={spotlight} />
      {entries.map((entry) => (
        <IndexLayerRow
          key={entry.key}
          entry={entry}
          layers={entryLayers(entry, spotlight, hiddenSet, bounds)}
          wideFocus={wideFocus}
          isMenuOpen={menuEntry === entry.id}
          onMenu={(trigger) => overlays.toggleMenu(entry.id, trigger)}
        />
      ))}
      <AddPathButton />
      <IndexRowOverlays overlays={overlays} />
    </>
  );
};
