import type { CSSProperties } from 'react';
import { useStageEdit } from '../hooks/use-stage-edit';
import { useStageNavigation } from '../hooks/use-stage-navigation';
import type { ConceptDoc as ConceptDocModel } from '../model/build-stages-doc';
import { StageDoc } from './stage-doc';

type ConceptDocProps = { concept: ConceptDocModel; color: string; onPlanStages: () => void };

const STATUS_LABELS: Record<ConceptDocModel['status'], string> = { draft: 'Draft', accepted: 'Accepted', 'in-progress': 'In progress', done: 'Done' };

const stagesText = (count: number) => `${count} ${count === 1 ? 'stage' : 'stages'} in order of work`;

export const ConceptDoc = ({ concept, color, onPlanStages }: ConceptDocProps) => {
  const edit = useStageEdit(concept.id);
  const navigation = useStageNavigation(concept.id);
  const hasStages = concept.stages.length > 0;
  return (
    <article className="bp-stages-concept" data-bp-concept-doc={concept.id} style={{ '--bp-concept': color } as CSSProperties}>
      <header className="bp-stages-concept-head">
        <p className="bp-stages-kicker">
          <i aria-hidden="true" />
          Concept · {STATUS_LABELS[concept.status]}
          {hasStages ? ` · ${stagesText(concept.stages.length)}` : ''}
        </p>
        <h1>{concept.name}</h1>
        {concept.summary && <p className="bp-stages-lead">{concept.summary}</p>}
        <button type="button" className="bp-stages-plan" data-bp-action="plan-stages" onClick={onPlanStages}>
          Plan stages…
        </button>
      </header>
      {!hasStages && <p className="bp-stages-none">No stages yet. Split the concept into stages to plan the work and keep its documentation here.</p>}
      {concept.stages.map((stage) => (
        <StageDoc key={stage.key} conceptId={concept.id} stage={stage} edit={edit} navigation={navigation} />
      ))}
      {concept.unplanned && <StageDoc conceptId={concept.id} stage={concept.unplanned} edit={edit} navigation={navigation} />}
    </article>
  );
};
