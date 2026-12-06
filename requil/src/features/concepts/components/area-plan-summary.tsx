import type { AreaStagePlan, NodePlan } from '@core/concepts';
import type { AreaPlanRequest } from '../model/area-plan-request';

type AreaPlanSummaryProps = { request: AreaPlanRequest; plan: AreaStagePlan | null };

const quoted = (text: string) => `“${text}”`;

const planText = (plan: NodePlan) => (plan.stageName ? `${quoted(plan.stageName)} of ${quoted(plan.conceptName)}` : `${quoted(plan.conceptName)}, no stage yet`);

const stepsText = ({ steps, label }: AreaPlanRequest) => {
  const below = steps - 1;
  if (below <= 0) return `1 step: ${quoted(label)}.`;
  return `${steps} steps: ${quoted(label)} and ${below} below it.`;
};

const todayText = ({ current, inheritedFrom }: AreaPlanRequest) => {
  if (!current) return 'Today: not planned.';
  if (current.isStart && current.source === 'switch') return `Today: its switch puts it into ${planText(current)}, and that wins over a plan written here.`;
  if (current.isStart) return `Today: planned here as ${planText(current)}.`;
  return `Today: inherits ${planText(current)}${inheritedFrom ? ` from ${quoted(inheritedFrom)}` : ''}.`;
};

const temporaryLine = ({ temporary, previousTemporary, temporaryEnd }: AreaStagePlan) => {
  if (temporary == null) return previousTemporary == null ? null : 'No longer temporary.';
  const end = temporaryEnd ? `removed in ${quoted(temporaryEnd.stageName)}` : 'its end is not decided';
  return `Temporary, ${end}.`;
};

const resultText = ({ concept, stage, isChange }: AreaStagePlan) => {
  if (!concept) return null;
  if (!isChange) return 'Nothing changes.';
  const conceptText = concept.isNew ? `a new concept ${quoted(concept.name)}` : quoted(concept.name);
  if (!stage) return `After: in ${conceptText}, no stage yet.`;
  if (stage.isNew) return `After: a new stage ${quoted(stage.name)} at the end of ${conceptText}.`;
  return `After: ${quoted(stage.name)} of ${conceptText}.`;
};

export const AreaPlanSummary = ({ request, plan }: AreaPlanSummaryProps) => {
  const isSwitchLocked = request.current?.isStart && request.current.source === 'switch';
  const result = plan ? resultText(plan) : null;
  return (
    <ul className="bp-area-summary" aria-live="polite">
      <li data-bp-summary="steps">{stepsText(request)}</li>
      {!!request.keepsOwn.length && (
        <li data-bp-summary="keeps">
          Keep their own plan: {request.keepsOwn.map((item) => `${quoted(item.label)} (${item.plan})`).join(', ')}.
        </li>
      )}
      <li data-bp-summary="today" className={isSwitchLocked ? 'bp-area-warning' : undefined}>
        {todayText(request)}
      </li>
      {result && <li data-bp-summary="result">{result}</li>}
      {plan && temporaryLine(plan) && <li data-bp-summary="temporary">{temporaryLine(plan)}</li>}
    </ul>
  );
};
