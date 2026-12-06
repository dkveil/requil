import type { CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent } from 'react';
import { PageValue } from '@features/entity-page';
import { Icon, LinkIcons } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useMoveMenu } from '../hooks/use-move-menu';
import { kanbanCardDomId } from '../model/kanban-card-dom-id';
import type { KanbanCard as KanbanCardModel, KanbanColumn } from '../model/kanban-cards';
import { KanbanMoveMenu } from './kanban-move-menu';

type KanbanCardProps = {
  card: KanbanCardModel;
  isSelected: boolean;
  isDragging: boolean;
  moveLabel: string;
  targets: KanbanColumn[];
  dragHandlers: HTMLAttributes<HTMLElement> & { draggable: boolean };
  onSelect: () => void;
  onOpen: () => void;
  onOpenTarget: (kind: string, id: string) => void;
  onMove: (column: KanbanColumn) => void;
  onStep: (step: number) => void;
};

const MOVE_KEY = 'm';
const STEP_BY_KEY: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

const isInnerControl = (event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>) =>
  event.target instanceof Element && event.target !== event.currentTarget && !!event.target.closest('button, a');

export const KanbanCard = ({ card, isSelected, isDragging, moveLabel, targets, dragHandlers, onSelect, onOpen, onOpenTarget, onMove, onStep }: KanbanCardProps) => {
  const menu = useMoveMenu();
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      onOpen();
      return;
    }
    if (event.key === ' ') {
      event.preventDefault();
      onSelect();
      return;
    }
    if (event.key === MOVE_KEY && !card.isLocked && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      menu.openMenu();
      return;
    }
    const step = STEP_BY_KEY[event.key];
    if (!step) return;
    event.preventDefault();
    onStep(step);
  };
  return (
    <article
      id={kanbanCardDomId(card.kind, card.id)}
      className={cn('bp-kanban-card', !!card.addedBy && 'bp-kanban-added')}
      data-bp-card=""
      data-kind={card.kind}
      data-id={card.id}
      data-column={card.column}
      data-locked={card.isLocked || undefined}
      data-dragging={isDragging || undefined}
      data-bp-stage-lit={card.stageColor ? '' : undefined}
      data-bp-stage-dim={card.isStageDim ? '' : undefined}
      style={card.stageColor ? ({ '--bp-lit': card.stageColor } as CSSProperties) : undefined}
      aria-selected={isSelected}
      aria-label={card.title}
      tabIndex={0}
      {...dragHandlers}
      onClick={(event) => !isInnerControl(event) && onSelect()}
      onDoubleClick={(event) => !isInnerControl(event) && onOpen()}
      onKeyDown={handleKeyDown}
    >
      <div className="bp-kanban-card-head">
        <h4>{card.title}</h4>
        <LinkIcons links={card.links} />
        {!card.isLocked && (
          <button ref={menu.triggerRef} type="button" className="bp-kanban-move" title={`${moveLabel}… (M)`} aria-label={`${moveLabel}…`} aria-haspopup="menu" onClick={menu.openMenu}>
            <Icon name="move" size={13} />
          </button>
        )}
      </div>
      {!!card.meta && <p className="bp-kanban-meta">{card.meta}</p>}
      {!!card.fields.length && (
        <div className="bp-kanban-fields">
          {card.fields.map((field) => (
            <PageValue key={field.key} value={field.value} onOpen={onOpenTarget} />
          ))}
        </div>
      )}
      {(!!card.state || !!card.addedBy) && (
        <p className="bp-kanban-foot">
          {!!card.state && (
            <span className="bp-kanban-state" data-state={card.state}>
              {card.state}
            </span>
          )}
          {!!card.addedBy && <span className="bp-kanban-origin">+ {card.addedBy}</span>}
        </p>
      )}
      {menu.anchor && (
        <KanbanMoveMenu
          label={moveLabel}
          anchor={menu.anchor}
          triggerRef={menu.triggerRef}
          columns={targets}
          current={card.column}
          onMove={onMove}
          onClose={menu.closeMenu}
          onReturnFocus={menu.returnFocus}
        />
      )}
    </article>
  );
};
