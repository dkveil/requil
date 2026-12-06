import type { TreeNode } from '../model/build-tree-nodes';
import { temporaryText } from '../model/temporary-text';
import { useTreeViewContext } from './tree-view-context';

type TemporaryChipProps = { node: TreeNode; isShort?: boolean };

export const TemporaryChip = ({ node, isShort = false }: TemporaryChipProps) => {
  const { model } = useTreeViewContext();
  const mark = model.temporaryOf(node);
  if (!mark?.isStart) return null;
  const text = temporaryText(mark, model.config.labels);
  return (
    <span className="bp-temp-chip" data-bp-temp-end={mark.end?.stageId ?? ''} title={text}>
      {isShort ? model.config.labels.temporary : text}
    </span>
  );
};
