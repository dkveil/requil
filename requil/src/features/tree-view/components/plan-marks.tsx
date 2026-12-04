import type { CSSProperties } from 'react';
import { Icon } from '@shared/components';
import type { TreeNode } from '../model/build-tree-nodes';
import { builtTitle } from '../model/built-title';
import { planTitle } from '../model/plan-props';
import { useTreeViewContext } from './tree-view-context';

type NodeMarkProps = { node: TreeNode };

export const PlanBadge = ({ node }: NodeMarkProps) => {
  const { model, marks } = useTreeViewContext();
  const plan = model.planOf(node);
  if (!marks.isOn || !plan?.isStart) return null;
  return (
    <span className="bp-plan-badge" data-bp-stage={plan.stageId ?? ''} title={planTitle(plan)} style={{ '--bp-mark': marks.colorOf(plan.conceptId) } as CSSProperties}>
      {plan.label}
    </span>
  );
};

export const BuiltMark = ({ node }: NodeMarkProps) => {
  const { model } = useTreeViewContext();
  if (!model.isBuilt(node)) return null;
  const title = builtTitle(model.config.labels.built, model.evidenceOf(node));
  return (
    <span className="bp-built-mark" role="img" aria-label={title} title={title}>
      <Icon name="check" size={11} />
    </span>
  );
};
