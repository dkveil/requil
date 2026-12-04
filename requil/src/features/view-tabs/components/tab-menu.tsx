import { useState } from 'react';
import { viewHtmlPath } from '@core/bundle';
import type { ViewDef } from '@core/model';
import { useCopyText } from '@features/shortcuts';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { viewFilePath } from '../model/view-type-options';
import { TabGroupSection } from './tab-group-section';

type TabMenuProps = {
  view: ViewDef;
  index: number;
  count: number;
  groups: string[];
  currentGroup: string | null;
  anchor: MenuAnchor;
  onRename: () => void;
  onMoveToGroup: (group: string | null) => void;
  onNewGroup: () => void;
  onDuplicate: () => void;
  onMove: (offset: number) => void;
  onDelete: () => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

const MOVE_LEFT = -1;
const MOVE_RIGHT = 1;

export const TabMenu = ({
  view,
  index,
  count,
  groups,
  currentGroup,
  anchor,
  onRename,
  onMoveToGroup,
  onNewGroup,
  onDuplicate,
  onMove,
  onDelete,
  onClose,
  onReturnFocus,
}: TabMenuProps) => {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const { copy } = useCopyText();
  const isFirst = index === 0;
  const isLast = index === count - 1;
  const filePath = typeof view.html === 'string' ? viewHtmlPath(view.id) : viewFilePath(view.id);
  const handleCopyPath = () => {
    copy(filePath).then(onClose, onClose);
  };
  return (
    <PopoverMenu label={`View ${view.name}`} anchor={anchor} onClose={onClose} onReturnFocus={onReturnFocus}>
      <button type="button" role="menuitem" data-bp-action="rename-view" onClick={onRename}>
        Rename…
      </button>
      <button type="button" role="menuitem" data-bp-action="duplicate-view" onClick={onDuplicate}>
        Duplicate
      </button>
      <hr />
      <TabGroupSection groups={groups} current={currentGroup} onMove={onMoveToGroup} onNewGroup={onNewGroup} />
      <button type="button" role="menuitem" data-bp-action="move-view-left" aria-disabled={isFirst} onClick={() => (isFirst ? null : onMove(MOVE_LEFT))}>
        Move left
      </button>
      <button type="button" role="menuitem" data-bp-action="move-view-right" aria-disabled={isLast} onClick={() => (isLast ? null : onMove(MOVE_RIGHT))}>
        Move right
      </button>
      <button type="button" role="menuitem" data-bp-action="copy-view-path" onClick={handleCopyPath}>
        Copy file path
        <small>{filePath}</small>
      </button>
      <hr />
      <button
        type="button"
        role="menuitem"
        className="bp-menu-danger"
        data-bp-action="delete-view"
        onClick={() => (isConfirmingDelete ? onDelete() : setIsConfirmingDelete(true))}
      >
        {isConfirmingDelete ? `Delete “${view.name}”? Click again to confirm` : 'Delete'}
      </button>
    </PopoverMenu>
  );
};
