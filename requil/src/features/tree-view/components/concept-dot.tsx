import type { CSSProperties } from 'react';
import type { NodePlan } from '@core/concepts';
import { useProjectActions } from '@entities/project';
import { planTitle } from '../model/plan-props';

type ConceptDotProps = { plan: NodePlan; color: string; showLabel: boolean; noStageLabel: string };

export const ConceptDot = ({ plan, color, showLabel, noStageLabel }: ConceptDotProps) => {
  const { revealConcept } = useProjectActions();
  const style = { '--bp-mark': color } as CSSProperties;
  const label = plan.stageId ? plan.label : noStageLabel;
  return (
    <button
      type="button"
      className="bp-concept-mark"
      data-bp-mark={plan.conceptId}
      data-bp-no-stage={!plan.stageId || undefined}
      style={style}
      title={plan.stageId ? planTitle(plan) : `${plan.conceptName} · ${noStageLabel}`}
      aria-label={plan.conceptName}
      onClick={() => revealConcept(plan.conceptId, plan.stageId)}
    >
      {showLabel && <span className="bp-plan-stage">{label}</span>}
    </button>
  );
};
