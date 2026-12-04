import type { RefObject } from 'react';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import type { KanbanColumn } from '../model/kanban-cards';

type KanbanMoveMenuProps = {
  label: string;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  columns: KanbanColumn[];
  current: string;
  onMove: (column: KanbanColumn) => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const KanbanMoveMenu = ({ label, anchor, triggerRef, columns, current, onMove, onClose, onReturnFocus }: KanbanMoveMenuProps) => (
  <PopoverMenu label={label} anchor={anchor} triggerRef={triggerRef} className="bp-kanban-move-menu" onClose={onClose} onReturnFocus={onReturnFocus}>
    <h3>{label}</h3>
    {columns.map((column) => (
      <button
        key={column.value}
        type="button"
        role="menuitemradio"
        aria-checked={column.value === current}
        data-bp-initial={column.value === current || undefined}
        data-column={column.value}
        onClick={() => {
          onReturnFocus();
          onMove(column);
        }}
      >
        {column.label}
      </button>
    ))}
  </PopoverMenu>
);
