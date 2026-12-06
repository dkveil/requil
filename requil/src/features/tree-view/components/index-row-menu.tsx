import type { RefObject } from 'react';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import type { TreeNode } from '../model/build-tree-nodes';
import { stepActionsOf } from './step-actions';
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
  const { model, actions, dialogs } = useTreeViewContext();
  const { labels } = model.config;
  const steps = stepActionsOf(model, dialogs, node);
  const run = (action: (() => void) | null) => () => {
    onClose();
    action?.();
  };
  const hasAdd = !!steps && (!!steps.addBelow || !!steps.addAfter || !!steps.addTransition);
  return (
    <PopoverMenu label={`${labels.rowMenu} ${label}`} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
      {model.canPlanArea(node) && (
        <button type="button" role="menuitem" data-bp-action="plan-area" onClick={onPlan}>
          {labels.planArea}
        </button>
      )}
      {model.canPlanArea(node) && hasAdd && <hr />}
      {steps?.addBelow && (
        <button type="button" role="menuitem" data-bp-action="add-below" onClick={run(steps.addBelow)}>
          {labels.addBelow}
        </button>
      )}
      {steps?.addAfter && (
        <button type="button" role="menuitem" data-bp-action="add-after" onClick={run(steps.addAfter)}>
          {labels.addAfter}
        </button>
      )}
      {steps?.addTransition && (
        <button type="button" role="menuitem" data-bp-action="add-transition" onClick={run(steps.addTransition)}>
          {labels.addTransition}
        </button>
      )}
      {(model.canPlanArea(node) || hasAdd) && model.canMarkScope(node) && <hr />}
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
      {!!node.entity && (
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={!!model.ownTemporaryOf(node)}
          data-bp-action="temporary"
          onClick={() => {
            actions.toggleTemporary(node.id);
            onReturnFocus();
          }}
        >
          {labels.temporary}
        </button>
      )}
      {!!node.entity && model.showsBuiltControls && (
        <button
          type="button"
          role="menuitemcheckbox"
          aria-checked={model.isBuilt(node)}
          data-bp-action="built"
          title={labels.builtHint}
          onClick={() => {
            actions.toggleBuilt(node.id);
            onReturnFocus();
          }}
        >
          {labels.built}
        </button>
      )}
      {steps?.deleteStep && (
        <>
          <hr />
          <button type="button" role="menuitem" className="bp-menu-danger" data-bp-action="delete-step" onClick={run(steps.deleteStep)}>
            {labels.deleteStep}
          </button>
        </>
      )}
    </PopoverMenu>
  );
};
