import type { AreaConceptPlan } from '@core/concepts';

type AreaPlanSummaryProps = { plan: AreaConceptPlan; switchKindName: string; nested: string[] };

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const names = (items: { name: string }[]) => items.map((item) => `“${item.name}”`).join(', ');

const targetText = ({ concept, stage }: AreaConceptPlan) => {
  const conceptText = concept.isNew ? `a new concept “${concept.name}”` : `concept “${concept.name}”`;
  if (!stage) return `Goes into ${conceptText}, in no stage.`;
  return `Goes into ${conceptText}, ${stage.isNew ? 'a new stage at the end' : 'stage'} “${stage.name}”.`;
};

export const AreaPlanSummary = ({ plan, switchKindName, nested }: AreaPlanSummaryProps) => (
  <ul className="bp-area-summary" aria-live="polite">
    <li data-bp-summary="steps">{plural(plan.stepCount, 'step', 'steps')} in this area.</li>
    <li data-bp-summary="switch">
      {plan.areaSwitch.isNew
        ? `A new ${switchKindName} “${plan.areaSwitch.name}” (${plan.areaSwitch.id}) is created, on by default, and becomes the condition of the first step.`
        : `The first step already has the ${switchKindName} “${plan.areaSwitch.name}”; it is used and nothing new is created.`}
    </li>
    {!!plan.joined.length && <li data-bp-summary="joined">Already used inside the area, joining too: {names(plan.joined)}.</li>}
    {!!plan.moves.length && (
      <li data-bp-summary="moves">
        Leaving another concept (a {switchKindName} belongs to one concept only): {plan.moves.map((move) => `“${move.name}” from “${move.conceptName}”`).join(', ')}.
      </li>
    )}
    <li data-bp-summary="target">{targetText(plan)}</li>
    {!!plan.restaged.length && (
      <li data-bp-summary="restaged">Leaving another stage: {plan.restaged.map((item) => `“${item.name}” from “${item.fromStage}”`).join(', ')}.</li>
    )}
    {!!nested.length && (
      <li data-bp-summary="nested" className="bp-area-warning">
        Hiding this concept also hides: {nested.join(', ')}.
      </li>
    )}
  </ul>
);
