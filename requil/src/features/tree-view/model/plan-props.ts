import type { CSSProperties } from 'react';
import type { NodePlan } from '@core/concepts';
import type { PlanMarks } from '../hooks/use-plan-marks';

type PlanAttributes = { 'data-bp-plan'?: 'start' | 'inherited'; 'data-bp-unbuilt'?: '' };

export const planAttributes = (marks: PlanMarks, plan: NodePlan | null, id: string): PlanAttributes => ({
  ...(marks.isOn && plan && { 'data-bp-plan': plan.isStart ? 'start' : 'inherited' }),
  ...(marks.unbuilt?.has(id) && { 'data-bp-unbuilt': '' }),
});

export const planStyle = (marks: PlanMarks, plan: NodePlan | null): CSSProperties =>
  marks.isOn && plan ? ({ '--bp-mark': marks.colorOf(plan.conceptId) } as CSSProperties) : {};

export const unbuiltProps = (marks: PlanMarks, id: string): PlanAttributes => (marks.unbuilt?.has(id) ? { 'data-bp-unbuilt': '' } : {});

export const planTitle = (plan: NodePlan) => (plan.stageName ? `${plan.conceptName} · ${plan.stageName}` : plan.conceptName);
