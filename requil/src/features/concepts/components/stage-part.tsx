import { fillLabel, type MapPanelLabels } from '@core/views';
import { SwitchGroup, type SwitchesPanelHandlers } from '@features/switches';
import { useStickyHeight } from '../hooks/use-sticky-height';
import type { StagePartView } from '../model/build-stage-parts';
import { stageMetaOf } from '../model/stage-meta';
import { StageLightButton } from './stage-light-button';
import { StageMetaLine } from './stage-meta-line';

type StagePartProps = {
  stage: StagePartView;
  shownPosition: number;
  labels: MapPanelLabels;
  detailsText: string;
  handlers: SwitchesPanelHandlers;
  isMenuOpen: boolean;
  onToggleMenu: (trigger: HTMLElement) => void;
  onSetFolded: (isFolded: boolean) => void;
};

const STAGE_HEAD_HEIGHT = '--bp-stage-head';

const bodyIdOf = (scope: string) => `bp-stage-body-${scope.replace(/[^\w-]/g, '-')}`;

export const StagePart = ({ stage, shownPosition, labels, detailsText, handlers, isMenuOpen, onToggleMenu, onSetFolded }: StagePartProps) => {
  const headRef = useStickyHeight<HTMLDivElement>(STAGE_HEAD_HEIGHT);
  const meta = stageMetaOf(stage, labels);
  const bodyId = bodyIdOf(stage.scope);
  return (
    <div
      className="bp-stage"
      data-bp-stage={stage.id ?? undefined}
      data-bp-unplanned={!stage.id || undefined}
      data-bp-folded={stage.isFolded || undefined}
      data-bp-lit={stage.isLit || undefined}
      data-bp-off-map={stage.isOffMap || undefined}
    >
      <div className="bp-stage-head" ref={headRef} title={stage.isOffMap ? fillLabel(labels.offMap, { position: shownPosition }) : undefined}>
        <button className="bp-stage-toggle" aria-expanded={!stage.isFolded} aria-controls={bodyId} onClick={() => onSetFolded(!stage.isFolded)}>
          <span className="bp-stage-badge" aria-hidden="true">
            {stage.id ? stage.position : ''}
          </span>
          <span className="bp-stage-name">{stage.name}</span>
          <StageMetaLine meta={meta} labels={labels} />
        </button>
        <span className="bp-stage-actions">
          <StageLightButton address={stage.scope} name={stage.name} label={labels.highlight} />
          {stage.id ? (
            <button
              className="bp-stage-more"
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label={fillLabel(labels.stageActions, { stage: stage.name })}
              onClick={(event) => onToggleMenu(event.currentTarget)}
            >
              …
            </button>
          ) : null}
        </span>
      </div>
      {stage.isFolded ? null : (
        <div id={bodyId} className="bp-stage-body">
          {stage.groups.map((group) => (
            <SwitchGroup key={group.name} group={group} detailsText={detailsText} handlers={handlers} />
          ))}
        </div>
      )}
    </div>
  );
};
