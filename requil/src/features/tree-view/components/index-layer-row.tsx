import { Icon } from '@shared/components';
import type { IndexEntry } from '../model/index-entries';
import type { EntryLayers } from '../model/index-layers';
import { useTreeViewContext } from './tree-view-context';

type IndexLayerRowProps = { entry: IndexEntry; layers: EntryLayers };

const ROW_INSET_PX = 4;

export const IndexLayerRow = ({ entry, layers }: IndexLayerRowProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  const isHidden = layers.hidden === 'self';
  return (
    <div className="bp-index-row" data-bp-spot={layers.spot ?? undefined} data-bp-hidden={layers.hidden ?? undefined}>
      <button
        data-focus={entry.anchor}
        data-bp-entry={entry.id}
        aria-pressed={layers.spot === 'active'}
        style={{ paddingLeft: entry.paddingLeft - ROW_INSET_PX }}
        onClick={() => actions.toggleSpotlight(entry.id)}
      >
        {entry.label}
      </button>
      {layers.hidden !== 'inherited' && (
        <button
          className="bp-eye"
          aria-pressed={isHidden}
          aria-label={`${labels.hide} ${entry.label}`}
          title={labels.hide}
          onClick={() => actions.toggleHidden(entry.id)}
        >
          <Icon name={isHidden ? 'eye-off' : 'eye'} />
        </button>
      )}
    </div>
  );
};
