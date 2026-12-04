import { Icon } from '@shared/components';
import type { IndexEntry } from '../model/index-entries';
import type { EntryLayers } from '../model/index-layers';
import { useTreeViewContext } from './tree-view-context';

type IndexLayerRowProps = { entry: IndexEntry; layers: EntryLayers; wideFocus: boolean };

const ROW_INSET_PX = 4;

export const IndexLayerRow = ({ entry, layers, wideFocus }: IndexLayerRowProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  const isHidden = layers.hidden === 'self';
  const node = model.everyNode.find((item) => item.id === entry.id);
  const canMark = !!node && model.canMarkScope(node);
  const isScopeStart = !!node && model.isScopeStart(node);
  const canWiden = !!model.config.scope && layers.spot === 'active';
  return (
    <div
      className="bp-index-row"
      data-bp-spot={layers.spot ?? undefined}
      data-bp-hidden={layers.hidden ?? undefined}
      data-bp-section={entry.isSection ? '' : undefined}
    >
      <button
        data-focus={entry.anchor}
        data-bp-entry={entry.id}
        aria-pressed={layers.spot === 'active'}
        style={{ paddingLeft: entry.paddingLeft - ROW_INSET_PX }}
        onClick={() => actions.toggleSpotlight(entry.id)}
      >
        {entry.label}
      </button>
      {canWiden && (
        <button className="bp-widen" aria-pressed={wideFocus} aria-label={`${labels.wholeBranch} ${entry.label}`} title={labels.wholeBranch} onClick={actions.toggleWideFocus}>
          <Icon name="widen" />
        </button>
      )}
      {canMark && (
        <button
          className="bp-scope-mark"
          aria-pressed={isScopeStart}
          aria-label={`${labels.scopeStart} ${entry.label}`}
          title={labels.scopeStart}
          onClick={() => actions.toggleScopeStart(entry.id)}
        >
          <Icon name="flag" />
        </button>
      )}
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
