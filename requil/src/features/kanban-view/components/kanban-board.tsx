import type { KanbanField, KanbanViewConfig } from '@core/views';
import { useKanbanDrag } from '../hooks/use-kanban-drag';
import { kanbanCardDomId } from '../model/kanban-card-dom-id';
import type { KanbanCard as KanbanCardModel, KanbanColumn as KanbanColumnModel } from '../model/kanban-cards';
import { KanbanCard } from './kanban-card';
import { KanbanColumn } from './kanban-column';

type KanbanBoardProps = {
  config: KanbanViewConfig;
  field: KanbanField;
  kindName: string;
  columns: KanbanColumnModel[];
  cards: KanbanCardModel[];
  selectedKey: string;
  onSelect: (card: KanbanCardModel) => void;
  onOpen: (card: KanbanCardModel) => void;
  onOpenTarget: (kind: string, id: string) => void;
  onMove: (card: KanbanCardModel, value: string) => void;
  onCreate: (column: KanbanColumnModel) => void;
};

const focusCard = (card: KanbanCardModel | undefined) => {
  if (!card) return;
  requestAnimationFrame(() => document.getElementById(kanbanCardDomId(card.kind, card.id))?.focus());
};

export const KanbanBoard = ({ config, field, kindName, columns, cards, selectedKey, onSelect, onOpen, onOpenTarget, onMove, onCreate }: KanbanBoardProps) => {
  const canDrop = (card: KanbanCardModel, column: KanbanColumnModel) => !card.isLocked && column.value !== card.column && (!column.isNoStatus || !field.isRequired);
  const drag = useKanbanDrag({ cards, canDrop, onDrop: (card, column) => onMove(card, column.value) });
  const moveTargets = (card: KanbanCardModel) => columns.filter((column) => column.value === card.column || canDrop(card, column));
  const newLabel = config.editable ? `${config.labels.new} ${kindName}` : null;
  return (
    <div className="bp-kanban-scroll">
      <div className="bp-kanban-board" data-dragging={drag.dragged ? '' : undefined}>
        {columns.map((column) => (
          <KanbanColumn
            key={column.isNoStatus ? '(none)' : column.value}
            column={column}
            isDropTarget={drag.overColumn === column.value}
            isDropAllowed={!!drag.dragged && canDrop(drag.dragged, column)}
            newLabel={newLabel}
            emptyLabel={config.labels.empty}
            dropHandlers={drag.columnHandlers(column)}
            onCreate={() => onCreate(column)}
          >
            {column.cards.map((card, position) => (
              <KanbanCard
                key={card.key}
                card={card}
                isSelected={card.key === selectedKey}
                isDragging={drag.draggingKey === card.key}
                moveLabel={config.labels.moveTo}
                targets={moveTargets(card)}
                dragHandlers={drag.cardHandlers(card)}
                onSelect={() => onSelect(card)}
                onOpen={() => onOpen(card)}
                onOpenTarget={onOpenTarget}
                onMove={(target) => {
                  onMove(card, target.value);
                  focusCard(card);
                }}
                onStep={(step) => focusCard(column.cards[position + step])}
              />
            ))}
          </KanbanColumn>
        ))}
      </div>
    </div>
  );
};
