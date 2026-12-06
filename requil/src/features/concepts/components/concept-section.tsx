import type { CSSProperties } from 'react';
import { fillLabel, type MapPanelLabels } from '@core/views';
import type { SwitchesPanelHandlers } from '@features/switches';
import { cn } from '@shared/lib/cn';
import { useStickyHeight } from '../hooks/use-sticky-height';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { fraction } from '../model/stage-meta';
import { ConceptBody } from './concept-body';
import { ConceptStagesBody } from './concept-stages-body';

type ConceptSectionProps = {
  concept: ConceptSectionView;
  labels: MapPanelLabels;
  detailsText: string;
  handlersFor: (scope: string) => SwitchesPanelHandlers;
  isMenuOpen: boolean;
  openStageMenu: string | null;
  onSetExpanded: (isExpanded: boolean) => void;
  onSetOn: (isOn: boolean) => void;
  onToggleMenu: (trigger: HTMLElement) => void;
  onShowStage: (stageId: string) => void;
  onToggleStageMenu: (stageId: string, trigger: HTMLElement) => void;
  onSetStageFolded: (scope: string, isFolded: boolean) => void;
};

const CONCEPT_HEAD_HEIGHT = '--bp-concept-head';

const bodyIdOf = (conceptId: string) => `bp-concept-body-${conceptId}`;

const shownStageLabel = ({ stages, shownStage }: ConceptSectionView, labels: MapPanelLabels) => {
  const stage = shownStage ? stages.find((candidate) => candidate.id === shownStage) : null;
  return stage ? fillLabel(labels.afterStage, { position: stage.position }) : '';
};

export const ConceptSection = ({
  concept,
  labels,
  detailsText,
  handlersFor,
  isMenuOpen,
  openStageMenu,
  onSetExpanded,
  onSetOn,
  onToggleMenu,
  onShowStage,
  onToggleStageMenu,
  onSetStageFolded,
}: ConceptSectionProps) => {
  const headRef = useStickyHeight<HTMLDivElement>(CONCEPT_HEAD_HEIGHT);
  const stageLabel = shownStageLabel(concept, labels);
  const bodyId = bodyIdOf(concept.id);
  return (
    <section
      className={cn('bp-concept', !concept.isOn && 'bp-concept-off')}
      data-bp-concept={concept.id}
      style={{ '--bp-concept': concept.color } as CSSProperties}
    >
      <div className="bp-concept-head" ref={headRef}>
        <button className="bp-concept-expand" aria-expanded={concept.isExpanded} aria-controls={bodyId} onClick={() => onSetExpanded(!concept.isExpanded)}>
          <i className="bp-concept-dot" />
          <span className="bp-concept-name">{concept.name}</span>
          <small className="bp-concept-meta">
            <span data-bp-status={concept.status}>{labels.status[concept.status]}</span>
            <span className="bp-concept-count" title={fillLabel(labels.onHint, { on: concept.ticked.length, total: concept.total })}>
              {labels.on} <b>{fraction(concept.ticked.length, concept.total)}</b>
            </span>
            {stageLabel ? <span className="bp-concept-stage">{stageLabel}</span> : null}
          </small>
        </button>
        <input
          type="checkbox"
          role="switch"
          className="bp-concept-switch"
          aria-label={fillLabel(labels.showConcept, { concept: concept.name })}
          title={fillLabel(labels.showConcept, { concept: concept.name })}
          checked={concept.isOn}
          onChange={(event) => onSetOn(event.target.checked)}
        />
        <button
          className="bp-concept-more"
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          aria-label={fillLabel(labels.conceptActions, { concept: concept.name })}
          onClick={(event) => onToggleMenu(event.currentTarget)}
        >
          …
        </button>
      </div>
      {concept.isExpanded && concept.stages.length ? (
        <ConceptStagesBody
          id={bodyId}
          concept={concept}
          labels={labels}
          detailsText={detailsText}
          handlersFor={handlersFor}
          openStageMenu={openStageMenu}
          onShowStage={onShowStage}
          onToggleStageMenu={onToggleStageMenu}
          onSetStageFolded={onSetStageFolded}
        />
      ) : null}
      {concept.isExpanded && !concept.stages.length ? <ConceptBody id={bodyId} groups={concept.groups} detailsText={detailsText} handlers={handlersFor(concept.id)} /> : null}
    </section>
  );
};
