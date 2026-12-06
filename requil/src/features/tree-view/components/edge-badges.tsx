import type { TreeNode } from '../model/build-tree-nodes';
import { PlanBadge } from './plan-marks';
import { TemporaryChip } from './temporary-chip';

type EdgeBadgesProps = { node: TreeNode };

export const EdgeBadges = ({ node }: EdgeBadgesProps) => (
  <span className="bp-edge-badges">
    <PlanBadge node={node} />
    <TemporaryChip node={node} />
  </span>
);
