import type { CSSProperties } from 'react';
import type { SwitchesPanelHandlers } from '@features/switches';
import { cn } from '@shared/lib/cn';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { CONCEPT_STATUS_LABELS } from '../model/concept-status-labels';
import { ConceptBody } from './concept-body';

type ConceptSectionProps = {
  concept: ConceptSectionView;
  detailsText: string;
  handlers: SwitchesPanelHandlers;
  isMenuOpen: boolean;
  onSetExpanded: (isExpanded: boolean) => void;
  onSetOn: (isOn: boolean) => void;
  onToggleMenu: (trigger: HTMLElement) => void;
};

const bodyIdOf = (conceptId: string) => `bp-concept-body-${conceptId}`;

export const ConceptSection = ({ concept, detailsText, handlers, isMenuOpen, onSetExpanded, onSetOn, onToggleMenu }: ConceptSectionProps) => (
  <section
    className={cn('bp-concept', !concept.isOn && 'bp-concept-off')}
    data-bp-concept={concept.id}
    style={{ '--bp-concept': concept.color } as CSSProperties}
  >
    <div className="bp-concept-head">
      <button
        className="bp-concept-expand"
        aria-expanded={concept.isExpanded}
        aria-controls={bodyIdOf(concept.id)}
        title={concept.name}
        onClick={() => onSetExpanded(!concept.isExpanded)}
      >
        <i className="bp-concept-dot" />
        <span className="bp-concept-name">{concept.name}</span>
        <small>
          <span data-bp-status={concept.status}>{CONCEPT_STATUS_LABELS[concept.status]}</span>
          <span className="bp-concept-count">
            {concept.ticked.length}/{concept.total}
          </span>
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
    {concept.isExpanded ? <ConceptBody id={bodyIdOf(concept.id)} groups={concept.groups} detailsText={detailsText} handlers={handlers} /> : null}
  </section>
);
