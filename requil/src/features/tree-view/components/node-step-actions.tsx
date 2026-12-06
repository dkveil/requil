import type { TreeNode } from '../model/build-tree-nodes';
import { stepActionsOf } from './step-actions';
import { useTreeViewContext } from './tree-view-context';

type NodeStepActionsProps = { node: TreeNode };

export const NodeStepActions = ({ node }: NodeStepActionsProps) => {
  const { model, dialogs } = useTreeViewContext();
  const steps = stepActionsOf(model, dialogs, node);
  if (!steps) return null;
  const { labels } = model.config;
  const items = [
    { action: 'add-below', label: labels.addBelow, run: steps.addBelow },
    { action: 'add-after', label: labels.addAfter, run: steps.addAfter },
    { action: 'add-transition', label: labels.addTransition, run: steps.addTransition },
  ].filter((item) => !!item.run);
  if (!items.length) return null;
  return (
    <div className="bp-node-actions">
      {items.map((item) => (
        <button key={item.action} type="button" data-bp-action={item.action} onClick={() => item.run?.()}>
          {item.label}
        </button>
      ))}
    </div>
  );
};
