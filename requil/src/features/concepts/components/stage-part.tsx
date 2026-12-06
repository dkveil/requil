import { SwitchGroup, type SwitchesPanelHandlers } from '@features/switches';
import { Icon } from '@shared/components';
import { cn } from '@shared/lib/cn';
import type { StagePartView } from '../model/build-stage-parts';

type StagePartProps = {
  stage: StagePartView;
  detailsText: string;
  handlers: SwitchesPanelHandlers;
  isMenuOpen: boolean;
  onToggleMenu: (trigger: HTMLElement) => void;
};

const builtTitle = ({ built, nodes }: StagePartView) => (built === nodes ? `Done: all ${nodes} planned steps are built` : `${built} of ${nodes} planned steps built`);

export const StagePart = ({ stage, detailsText, handlers, isMenuOpen, onToggleMenu }: StagePartProps) => (
  <div className={cn('bp-stage', !stage.id && 'bp-stage-unplanned')} data-bp-stage={stage.id ?? undefined}>
    <div className="bp-stage-head">
      <span className="bp-stage-name" title={stage.address || stage.name}>
        {stage.id ? `${stage.position}. ${stage.name}` : stage.name}
      </span>
      <span className="bp-concept-count">
        {stage.ticked.length}/{stage.total}
      </span>
      {stage.nodes > 0 && (
        <span className="bp-stage-built" data-bp-done={stage.built === stage.nodes || undefined} title={builtTitle(stage)}>
          <Icon name="check" size={11} />
          {stage.built}/{stage.nodes}
        </span>
      )}
      {stage.id ? (
        <button
          className="bp-stage-more"
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label={`Actions for stage ${stage.name}`}
          onClick={(event) => onToggleMenu(event.currentTarget)}
        >
          …
        </button>
      ) : null}
    </div>
    {stage.groups.map((group) => (
      <SwitchGroup key={group.name} group={group} detailsText={detailsText} handlers={handlers} />
    ))}
  </div>
);
