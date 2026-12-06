import { Icon } from '@shared/components';
import type { IndexEntry } from '../model/index-entries';
import type { EntryLayers } from '../model/index-layers';
import { stageAttributes, stageStyle } from '../model/plan-props';
import { ConceptDot } from './concept-dot';
import { BuiltMark } from './plan-marks';
import { stepActionsOf } from './step-actions';
import { TemporaryChip } from './temporary-chip';
import { useTreeViewContext } from './tree-view-context';

type IndexLayerRowProps = {
  entry: IndexEntry;
  layers: EntryLayers;
  wideFocus: boolean;
  isMenuOpen: boolean;
  onMenu: (trigger: HTMLElement) => void;
};

const ROW_INSET_PX = 4;

export const IndexLayerRow = ({ entry, layers, wideFocus, isMenuOpen, onMenu }: IndexLayerRowProps) => {
  const { model, actions, marks, dialogs } = useTreeViewContext();
  const { labels } = model.config;
  const isHidden = layers.hidden === 'self';
  const node = model.everyNode.find((item) => item.id === entry.id);
  const hasMenu = !!node && (model.canMarkScope(node) || model.canPlanArea(node) || !!stepActionsOf(model, dialogs, node) || (!!node.entity && model.showsBuiltControls));
  const plan = node ? model.planOf(node) : null;
  const start = plan?.isStart ? plan : null;
  const isLifted = !!node && model.isLifted(node);
  const canWiden = !!model.config.scope && layers.spot === 'active';
  return (
    <div
      className="bp-index-row"
      data-bp-spot={layers.spot ?? undefined}
      data-bp-hidden={layers.hidden ?? undefined}
      data-bp-section={entry.isSection ? '' : undefined}
      data-bp-lifted={isLifted || undefined}
      style={stageStyle(marks, entry.id)}
      {...stageAttributes(marks, entry.id)}
    >
      <button
        data-focus={entry.anchor}
        data-bp-entry={entry.id}
        aria-pressed={layers.spot === 'active'}
        style={{ paddingLeft: entry.paddingLeft - ROW_INSET_PX }}
        onClick={() => actions.toggleSpotlight(entry.id)}
      >
        {isLifted && (
          <span className="bp-lifted-mark" role="img" aria-label={labels.lifted} title={labels.lifted}>
            <Icon name="branch" size={11} />
          </span>
        )}
        {entry.label}
        {node && <BuiltMark node={node} />}
      </button>
      {node && <TemporaryChip node={node} isShort />}
      {start && <ConceptDot plan={start} color={marks.colorOf(start.conceptId)} showLabel={marks.isOn} noStageLabel={labels.noStage} />}
      {canWiden && (
        <button className="bp-widen" aria-pressed={wideFocus} aria-label={`${labels.wholeBranch} ${entry.label}`} title={labels.wholeBranch} onClick={actions.toggleWideFocus}>
          <Icon name="widen" />
        </button>
      )}
      {hasMenu && (
        <button
          className="bp-row-more"
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label={`${labels.rowMenu} ${entry.label}`}
          title={labels.rowMenu}
          onClick={(event) => onMenu(event.currentTarget)}
        >
          <Icon name="more" />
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
