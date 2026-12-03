import type { CSSProperties } from 'react';
import type { SwitchesPanelHandlers } from '@features/switches';
import { cn } from '@shared/lib/cn';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { CONCEPT_STATUS_LABELS } from '../model/concept-status-labels';
import { ConceptBody } from './concept-body';
import { ConceptStagesBody } from './concept-stages-body';

type ConceptSectionProps = {
  concept: ConceptSectionView;
  detailsText: string;
  handlersFor: (scope: string) => SwitchesPanelHandlers;
  isMenuOpen: boolean;
  openStageMenu: string | null;
  onSetExpanded: (isExpanded: boolean) => void;
  onSetOn: (isOn: boolean) => void;
  onToggleMenu: (trigger: HTMLElement) => void;
  onShowStage: (stageId: string) => void;
  onToggleStageMenu: (stageId: string, trigger: HTMLElement) => void;
};

const bodyIdOf = (conceptId: string) => `bp-concept-body-${conceptId}`;

const shownStageLabel = ({ stages, shownStage }: ConceptSectionView) => {
  const stage = shownStage ? stages.find((candidate) => candidate.id === shownStage) : null;
  return stage ? `after stage ${stage.position}` : '';
};

export const ConceptSection = ({
  concept,
  detailsText,
  handlersFor,
  isMenuOpen,
  openStageMenu,
  onSetExpanded,
  onSetOn,
  onToggleMenu,
  onShowStage,
  onToggleStageMenu,
}: ConceptSectionProps) => {
  const stageLabel = shownStageLabel(concept);
  const bodyId = bodyIdOf(concept.id);
  return (
    <section
      className={cn('bp-concept', !concept.isOn && 'bp-concept-off')}
      data-bp-concept={concept.id}
      style={{ '--bp-concept': concept.color } as CSSProperties}
    >
      <div className="bp-concept-head">
        <button className="bp-concept-expand" aria-expanded={concept.isExpanded} aria-controls={bodyId} title={concept.name} onClick={() => onSetExpanded(!concept.isExpanded)}>
          <i className="bp-concept-dot" />
          <span className="bp-concept-name">{concept.name}</span>
          <small>
            <span data-bp-status={concept.status}>{CONCEPT_STATUS_LABELS[concept.status]}</span>
            <span className="bp-concept-count">
              {concept.ticked.length}/{concept.total}
            </span>
            {stageLabel ? <span className="bp-concept-stage">{stageLabel}</span> : null}
          </small>
        </button>
        <input
          type="checkbox"
          role="switch"
          className="bp-concept-switch"
          aria-label={`Show concept ${concept.name} on the map`}
          checked={concept.isOn}
          onChange={(event) => onSetOn(event.target.checked)}
        />
        <button
          className="bp-concept-more"
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label={`Actions for concept ${concept.name}`}
          onClick={(event) => onToggleMenu(event.currentTarget)}
        >
          …
        </button>
      </div>
      {concept.isExpanded && concept.stages.length ? (
        <ConceptStagesBody
          id={bodyId}
          concept={concept}
          detailsText={detailsText}
          handlersFor={handlersFor}
          openStageMenu={openStageMenu}
          onShowStage={onShowStage}
          onToggleStageMenu={onToggleStageMenu}
        />
      ) : null}
      {concept.isExpanded && !concept.stages.length ? <ConceptBody id={bodyId} groups={concept.groups} detailsText={detailsText} handlers={handlersFor(concept.id)} /> : null}
    </section>
  );
};
