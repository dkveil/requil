import type { CSSProperties, PointerEvent } from 'react';
import type { TreeNode } from '../model/build-tree-nodes';
import { planTitle } from '../model/plan-props';
import { useTreeViewContext } from './tree-view-context';

type PlanActionProps = { node: TreeNode };

const stopPress = (event: PointerEvent) => event.stopPropagation();

export const PlanAction = ({ node }: PlanActionProps) => {
  const { model, marks, dialogs } = useTreeViewContext();
  if (!model.canPlanArea(node)) return null;
  const { labels } = model.config;
  const plan = model.planOf(node);
  const open = () => dialogs.openPlan(node.id);
  if (!plan) {
    return (
      <div className="bp-plan-action" data-bp-plan-action="none">
        <button type="button" data-bp-action="plan-node" onPointerDown={stopPress} onClick={open}>
          {labels.planArea}
        </button>
      </div>
    );
  }
  return (
    <div className="bp-plan-action" data-bp-plan-action={plan.isStart ? 'start' : 'inherited'}>
      <span>{labels.stage}</span>
      <span className="bp-plan-badge" title={planTitle(plan)} style={{ '--bp-mark': marks.colorOf(plan.conceptId) } as CSSProperties}>
        {plan.label}
      </span>
      <button type="button" data-bp-action="change-plan" aria-label={`${labels.changePlan} ${labels.stage}`} onPointerDown={stopPress} onClick={open}>
        {labels.changePlan}
      </button>
    </div>
  );
};
