import type { SwitchesPanelHandlers } from '@features/switches';
import type { LooseSectionView } from '../model/build-concepts-view';
import { ConceptBody } from './concept-body';

type LooseSectionProps = { loose: LooseSectionView; detailsText: string; handlers: SwitchesPanelHandlers; onCreate: () => void };

const LOOSE_HEADING = 'Not in a concept';
const CREATE_LABEL = 'New concept from ticked…';
const NOTHING_TICKED_REASON = 'Tick the features to put into the new concept first';

export const LooseSection = ({ loose, detailsText, handlers, onCreate }: LooseSectionProps) => {
  const isBlocked = !loose.ticked.length;
  return (
    <section className="bp-concept bp-concept-loose">
      <div className="bp-concept-head">
        <h3 className="bp-concept-heading">{LOOSE_HEADING}</h3>
        <button
          id="bp-concept-new"
          aria-disabled={isBlocked}
          title={isBlocked ? NOTHING_TICKED_REASON : undefined}
          onClick={() => (isBlocked ? null : onCreate())}
        >
          {CREATE_LABEL}
        </button>
      </div>
      <ConceptBody groups={loose.groups} detailsText={detailsText} handlers={handlers} />
    </section>
  );
};
