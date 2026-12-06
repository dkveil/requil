import type { CSSProperties } from 'react';
import { fillLabel, type StagesLabels } from '@core/views';
import { useStageEdit } from '../hooks/use-stage-edit';
import { useStageNavigation } from '../hooks/use-stage-navigation';
import type { ConceptDoc as ConceptDocModel } from '../model/build-stages-doc';
import { StageDoc } from './stage-doc';

type ConceptDocProps = { concept: ConceptDocModel; color: string; labels: StagesLabels; onPlanStages: () => void };

const stagesText = (labels: StagesLabels, count: number) => fillLabel(count === 1 ? labels.stagesOne : labels.stagesMany, { count });

export const ConceptDoc = ({ concept, color, labels, onPlanStages }: ConceptDocProps) => {
  const edit = useStageEdit(concept.id);
  const navigation = useStageNavigation(concept.id);
  const hasStages = concept.stages.length > 0;
  return (
    <article className="bp-stages-concept" data-bp-concept-doc={concept.id} style={{ '--bp-concept': color } as CSSProperties}>
      <header className="bp-stages-concept-head">
        <p className="bp-stages-kicker">
          <i aria-hidden="true" />
          {labels.concept} · {labels.status[concept.status]}
          {hasStages ? ` · ${stagesText(labels, concept.stages.length)}` : ''}
        </p>
        <h1>{concept.name}</h1>
        {concept.summary && <p className="bp-stages-lead">{concept.summary}</p>}
        <button type="button" className="bp-stages-plan" data-bp-action="plan-stages" onClick={onPlanStages}>
          {labels.planStages}
        </button>
      </header>
      {!hasStages && <p className="bp-stages-none">{labels.noStages}</p>}
      {concept.stages.map((stage) => (
        <StageDoc key={stage.key} conceptId={concept.id} stage={stage} labels={labels} edit={edit} navigation={navigation} />
      ))}
      {concept.unplanned && <StageDoc conceptId={concept.id} stage={concept.unplanned} labels={labels} edit={edit} navigation={navigation} />}
    </article>
  );
};
