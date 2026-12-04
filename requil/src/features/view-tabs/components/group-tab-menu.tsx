import { PopoverMenu, type MenuAnchor } from '@shared/components';

type GroupTabMenuProps = { name: string; anchor: MenuAnchor; onRename: () => void; onUngroup: () => void; onClose: () => void; onReturnFocus: () => void };

export const GroupTabMenu = ({ name, anchor, onRename, onUngroup, onClose, onReturnFocus }: GroupTabMenuProps) => (
  <PopoverMenu label={`Group ${name}`} anchor={anchor} onClose={onClose} onReturnFocus={onReturnFocus}>
    <button type="button" role="menuitem" data-bp-action="rename-group" onClick={onRename}>
      Rename group…
    </button>
    <button type="button" role="menuitem" data-bp-action="ungroup" onClick={onUngroup}>
      Ungroup
      <small>The views stay, as separate tabs.</small>
    </button>
  </PopoverMenu>
);
