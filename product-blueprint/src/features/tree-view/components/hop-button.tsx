import type { TreeNode } from '../model/build-tree-nodes';
import { useTreeViewContext } from './tree-view-context';

type HopButtonProps = { node: TreeNode; text: string };

export const HopButton = ({ node, text }: HopButtonProps) => {
  const { model, actions } = useTreeViewContext();
  const goto = model.gotoOf(node);
  const handleClick = () => (goto ? actions.showAnchor(goto) : actions.forceSelect(node.id));
  return (
    <button className="bp-hop" data-select={goto ? '' : node.id} data-goto={goto || undefined} onClick={handleClick}>
      {text}
    </button>
  );
};
