import type { CSSProperties } from 'react';
import type { NodePlan } from '@core/concepts';
import { useProjectActions } from '@entities/project';
import { planTitle } from '../model/plan-props';

type ConceptDotProps = { plan: NodePlan; color: string; showLabel: boolean };

export const ConceptDot = ({ plan, color, showLabel }: ConceptDotProps) => {
  const { revealConcept } = useProjectActions();
  const style = { '--bp-mark': color } as CSSProperties;
  return (
    <button
      type="button"
      className="bp-concept-mark"
      data-bp-mark={plan.conceptId}
      style={style}
      title={planTitle(plan)}
      aria-label={plan.conceptName}
      onClick={() => revealConcept(plan.conceptId, plan.stageId)}
    >
      {showLabel && <span className="bp-plan-stage">{plan.label}</span>}
    </button>
  );
};
