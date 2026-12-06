import type { AreaStagePlan, NodePlan } from '@core/concepts';
import { fillLabel, type PlanDialogLabels } from '@core/views';
import type { AreaPlanRequest } from '../model/area-plan-request';

type AreaPlanSummaryProps = { request: AreaPlanRequest; plan: AreaStagePlan | null; texts: PlanDialogLabels };

const planText = (texts: PlanDialogLabels, plan: NodePlan) =>
  plan.stageName ? fillLabel(texts.planStage, { stage: plan.stageName, concept: plan.conceptName }) : fillLabel(texts.planConcept, { concept: plan.conceptName });

const stepsText = (texts: PlanDialogLabels, { steps, label }: AreaPlanRequest) => {
  const below = steps - 1;
  if (below <= 0) return fillLabel(texts.stepsOne, { label });
  return fillLabel(texts.stepsMany, { count: steps, label, below });
};

const todayText = (texts: PlanDialogLabels, { current, inheritedFrom }: AreaPlanRequest) => {
  if (!current) return texts.todayNone;
  const plan = planText(texts, current);
  if (current.isStart && current.source === 'switch') return fillLabel(texts.todaySwitch, { plan });
  if (current.isStart) return fillLabel(texts.todayHere, { plan });
  return inheritedFrom ? fillLabel(texts.todayInheritedFrom, { plan, from: inheritedFrom }) : fillLabel(texts.todayInherited, { plan });
};

const temporaryLine = (texts: PlanDialogLabels, { temporary, previousTemporary, temporaryEnd }: AreaStagePlan) => {
  if (temporary == null) return previousTemporary == null ? null : texts.notTemporary;
  return temporaryEnd ? fillLabel(texts.temporaryUntil, { stage: temporaryEnd.stageName }) : texts.temporaryOpen;
};

const resultText = (texts: PlanDialogLabels, { concept, stage, isChange }: AreaStagePlan) => {
  if (!concept) return null;
  if (!isChange) return texts.nothingChanges;
  const conceptText = fillLabel(concept.isNew ? texts.aNewConcept : texts.existingConcept, { name: concept.name });
  if (!stage) return fillLabel(texts.afterConcept, { concept: conceptText });
  return fillLabel(stage.isNew ? texts.afterNewStage : texts.afterStage, { stage: stage.name, concept: conceptText });
};

export const AreaPlanSummary = ({ request, plan, texts }: AreaPlanSummaryProps) => {
  const isSwitchLocked = request.current?.isStart && request.current.source === 'switch';
  const result = plan ? resultText(texts, plan) : null;
  const temporary = plan ? temporaryLine(texts, plan) : null;
  return (
    <ul className="bp-area-summary" aria-live="polite">
      <li data-bp-summary="steps">{stepsText(texts, request)}</li>
      {!!request.keepsOwn.length && (
        <li data-bp-summary="keeps">
          {fillLabel(texts.keepOwn, { items: request.keepsOwn.map((item) => fillLabel(texts.keepOwnItem, { label: item.label, plan: item.plan })).join(', ') })}
        </li>
      )}
      <li data-bp-summary="today" className={isSwitchLocked ? 'bp-area-warning' : undefined}>
        {todayText(texts, request)}
      </li>
      {result && <li data-bp-summary="result">{result}</li>}
      {temporary && <li data-bp-summary="temporary">{temporary}</li>}
    </ul>
  );
};
