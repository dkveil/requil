import { useMemo, useState, type FormEvent } from 'react';
import { checkConceptStages } from '@core/concepts';
import type { ConceptDef } from '@core/model';
import { useProjectActions, useSwitchEngine } from '@entities/project';
import {
  addStage,
  assignFeature,
  initialDraft,
  moveStage,
  removeStage,
  renameStage,
  resolveStages,
  type StagePlanDraft,
} from '../model/stage-plan-draft';

type UseStagePlanParams = { concept: ConceptDef; onDone: () => void };

export type PlanFeature = { id: string; name: string; stageKey: string };

export const useStagePlan = ({ concept, onDone }: UseStagePlanParams) => {
  const { updateConcept } = useProjectActions();
  const engine = useSwitchEngine();
  const [draft, setDraft] = useState<StagePlanDraft>(() => initialDraft(concept));
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stages = useMemo(() => resolveStages(draft, concept.features), [draft, concept.features]);
  const findings = useMemo(
    () => checkConceptStages({ ...concept, stages }, (feature) => engine?.switchView(feature)?.requires ?? []),
    [concept, stages, engine],
  );
  const hasErrors = findings.some((finding) => finding.level === 'error');
  const features: PlanFeature[] = concept.features.map((id) => ({ id, name: engine?.switchView(id)?.name || id, stageKey: draft.assignment[id] ?? '' }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (hasErrors) return;
    setIsPending(true);
    setError(null);
    try {
      await updateConcept(concept.id, { stages });
      onDone();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setIsPending(false);
    }
  };

  return {
    stages: draft.stages,
    features,
    findings,
    hasErrors,
    isPending,
    error,
    handleSubmit,
    handleAdd: () => setDraft(addStage),
    handleRename: (key: string, name: string) => setDraft((current) => renameStage(current, key, name)),
    handleMove: (key: string, offset: number) => setDraft((current) => moveStage(current, key, offset)),
    handleRemove: (key: string) => setDraft((current) => removeStage(current, key)),
    handleAssign: (feature: string, key: string) => setDraft((current) => assignFeature(current, feature, key)),
  };
};

export type StagePlanModel = ReturnType<typeof useStagePlan>;
