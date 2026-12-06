import type { MapPanelLabels } from '@core/views';
import type { SwitchesPanelHandlers } from '@features/switches';
import type { LooseSectionView } from '../model/build-concepts-view';
import { ConceptBody } from './concept-body';

type LooseSectionProps = { loose: LooseSectionView; labels: MapPanelLabels; detailsText: string; handlers: SwitchesPanelHandlers; onCreate: () => void };

export const LooseSection = ({ loose, labels, detailsText, handlers, onCreate }: LooseSectionProps) => {
  const isBlocked = !loose.ticked.length;
  return (
    <section className="bp-concept bp-concept-loose">
      <div className="bp-concept-head">
        <h3 className="bp-concept-heading">{labels.notInConcept}</h3>
        <button id="bp-concept-new" aria-disabled={isBlocked} title={isBlocked ? labels.newConceptBlocked : undefined} onClick={() => (isBlocked ? null : onCreate())}>
          {labels.newConcept}
        </button>
      </div>
      <ConceptBody groups={loose.groups} detailsText={detailsText} handlers={handlers} />
    </section>
  );
};
