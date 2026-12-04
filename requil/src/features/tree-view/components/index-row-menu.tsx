import type { RefObject } from 'react';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import type { TreeNode } from '../model/build-tree-nodes';
import { useTreeViewContext } from './tree-view-context';

type IndexRowMenuProps = {
  node: TreeNode;
  label: string;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onPlan: () => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const IndexRowMenu = ({ node, label, anchor, triggerRef, onPlan, onClose, onReturnFocus }: IndexRowMenuProps) => {
  const { model, actions } = useTreeViewContext();
  const { labels } = model.config;
  return (
    <PopoverMenu label={`${labels.rowMenu} ${label}`} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
      {model.canPlanArea(node) && (
        <button type="button" role="menuitem" data-bp-action="plan-area" onClick={onPlan}>
          {labels.planArea}
        </button>
      )}
      {model.canPlanArea(node) && model.canMarkScope(node) && <hr />}
      {model.canMarkScope(node) && (
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={model.isScopeStart(node)}
          data-bp-action="scope-start"
          onClick={() => {
            actions.toggleScopeStart(node.id);
            onReturnFocus();
          }}
        >
          {labels.scopeStart}
        </button>
      )}
    </PopoverMenu>
  );
};
