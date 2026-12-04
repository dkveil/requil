import { useState, type DragEvent } from 'react';
import type { KanbanCard, KanbanColumn } from '../model/kanban-cards';

const DRAG_TYPE = 'text/plain';

type UseKanbanDragParams = { cards: KanbanCard[]; canDrop: (card: KanbanCard, column: KanbanColumn) => boolean; onDrop: (card: KanbanCard, column: KanbanColumn) => void };

export const useKanbanDrag = ({ cards, canDrop, onDrop }: UseKanbanDragParams) => {
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);
  const dragged = cards.find((card) => card.key === draggingKey) ?? null;

  const reset = () => {
    setDraggingKey(null);
    setOverColumn(null);
  };

  const cardHandlers = (card: KanbanCard) => ({
    draggable: !card.isLocked,
    onDragStart: (event: DragEvent<HTMLElement>) => {
      if (card.isLocked) return;
      event.dataTransfer.setData(DRAG_TYPE, card.key);
      event.dataTransfer.effectAllowed = 'move';
      setDraggingKey(card.key);
    },
    onDragEnd: reset,
  });

  const columnHandlers = (column: KanbanColumn) => ({
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (!dragged || !canDrop(dragged, column)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (overColumn !== column.value) setOverColumn(column.value);
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
      if (overColumn === column.value) setOverColumn(null);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      event.preventDefault();
      const card = dragged;
      reset();
      if (card && canDrop(card, column)) onDrop(card, column);
    },
  });

  return { draggingKey, overColumn, dragged, cardHandlers, columnHandlers };
};
