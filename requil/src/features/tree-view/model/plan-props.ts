import type { CSSProperties } from 'react';
import type { NodePlan } from '@core/concepts';
import type { PlanMarks } from '../hooks/use-plan-marks';

type StageAttributes = { 'data-bp-stage-lit'?: ''; 'data-bp-stage-dim'?: '' };

type PlanAttributes = StageAttributes & { 'data-bp-plan'?: 'start' | 'inherited'; 'data-bp-unbuilt'?: '' };

const LIT_COLOR = '--bp-lit';

export const stageAttributes = ({ stageLit }: PlanMarks, id: string): StageAttributes => {
  if (!stageLit) return {};
  return stageLit.has(id) ? { 'data-bp-stage-lit': '' } : { 'data-bp-stage-dim': '' };
};

export const stageStyle = ({ stageLit }: PlanMarks, id: string): CSSProperties => {
  const color = stageLit?.get(id);
  return color ? ({ [LIT_COLOR]: color } as CSSProperties) : {};
};

export const planAttributes = (marks: PlanMarks, plan: NodePlan | null, id: string): PlanAttributes => ({
  ...(marks.isOn && plan && { 'data-bp-plan': plan.isStart ? 'start' : 'inherited' }),
  ...(marks.unbuilt?.has(id) && { 'data-bp-unbuilt': '' }),
  ...stageAttributes(marks, id),
});

export const planStyle = (marks: PlanMarks, plan: NodePlan | null, id: string): CSSProperties => ({
  ...(marks.isOn && plan ? ({ '--bp-mark': marks.colorOf(plan.conceptId) } as CSSProperties) : {}),
  ...stageStyle(marks, id),
});

export const unbuiltProps = (marks: PlanMarks, id: string): PlanAttributes => ({
  ...(marks.unbuilt?.has(id) && { 'data-bp-unbuilt': '' }),
  ...(marks.stageLit && !marks.stageLit.has(id) && { 'data-bp-stage-dim': '' }),
});

export const planTitle = (plan: NodePlan) => (plan.stageName ? `${plan.conceptName} · ${plan.stageName}` : plan.conceptName);
