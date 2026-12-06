import { useState } from 'react';
import type { ConceptStage } from '@core/model';
import { useBundle, useProjectActions } from '@entities/project';

export type StageTextField = 'summary' | 'notes';

export type StageEditing = { stageId: string; field: StageTextField } | null;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const withText = (stages: ConceptStage[], stageId: string, field: StageTextField, value: string) =>
  stages.map((stage) => (stage.id === stageId ? { ...stage, [field]: value } : stage));

export const useStageEdit = (conceptId: string) => {
  const bundle = useBundle();
  const { updateConcept } = useProjectActions();
  const [editing, setEditing] = useState<StageEditing>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = (stageId: string, field: StageTextField) => {
    setError(null);
    setEditing({ stageId, field });
  };

  const cancel = () => {
    setError(null);
    setEditing(null);
  };

  const save = async (value: string) => {
    const stages = bundle?.concepts.find((concept) => concept.id === conceptId)?.stages;
    if (!editing || !stages) return;
    setIsPending(true);
    setError(null);
    try {
      await updateConcept(conceptId, { stages: withText(stages, editing.stageId, editing.field, value) });
      setEditing(null);
    } catch (failure) {
      setError(messageOf(failure));
    }
    setIsPending(false);
  };

  return { editing, isPending, error, start, cancel, save };
};

export type StageEdit = ReturnType<typeof useStageEdit>;
