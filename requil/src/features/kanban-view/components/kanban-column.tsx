import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '@shared/components';
import type { KanbanColumn as KanbanColumnModel } from '../model/kanban-cards';

type KanbanColumnProps = {
  column: KanbanColumnModel;
  isDropTarget: boolean;
  isDropAllowed: boolean;
  newLabel: string | null;
  emptyLabel: string;
  dropHandlers: HTMLAttributes<HTMLElement>;
  onCreate: () => void;
  children: ReactNode;
};

export const KanbanColumn = ({ column, isDropTarget, isDropAllowed, newLabel, emptyLabel, dropHandlers, onCreate, children }: KanbanColumnProps) => (
  <section
    className="bp-kanban-column"
    data-column={column.value}
    data-no-status={column.isNoStatus || undefined}
    data-drop={isDropTarget ? 'over' : isDropAllowed ? 'allowed' : undefined}
    aria-label={column.label}
    {...dropHandlers}
  >
    <header>
      <h3>{column.label}</h3>
      <span className="bp-kanban-count">{column.cards.length}</span>
    </header>
    <div className="bp-kanban-cards">
      {children}
      {!column.cards.length && <p className="bp-kanban-empty">{emptyLabel}</p>}
    </div>
    {!!newLabel && (
      <button type="button" className="bp-kanban-new" data-column={column.value} onClick={onCreate}>
        <Icon name="plus" size={12} />
        <span>{newLabel}</span>
      </button>
    )}
  </section>
);
