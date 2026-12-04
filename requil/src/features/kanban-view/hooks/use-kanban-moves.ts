import { useCallback, useState } from 'react';
import { useProjectActions } from '@entities/project';
import { NO_STATUS_VALUE, type KanbanCard } from '../model/kanban-cards';

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

const without = (overrides: Record<string, string>, key: string) => Object.fromEntries(Object.entries(overrides).filter(([name]) => name !== key));

export const useKanbanMoves = (field: string) => {
  const { patchEntity } = useProjectActions();
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const move = useCallback(
    async (card: KanbanCard, value: string) => {
      if (!field || card.isLocked || card.column === value) return;
      setError(null);
      setOverrides((current) => ({ ...current, [card.key]: value }));
      try {
        await patchEntity(card.kind, card.id, value === NO_STATUS_VALUE ? { unset: [field] } : { set: { [field]: value } });
      } catch (failure) {
        setError(`Could not move “${card.title}”: ${errorMessage(failure)}`);
      } finally {
        setOverrides((current) => without(current, card.key));
      }
    },
    [field, patchEntity],
  );

  const dismissError = useCallback(() => setError(null), []);

  return { overrides, error, move, dismissError };
};
