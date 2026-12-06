import { useMemo, useState } from 'react';
import { planAreaStage } from '@core/concepts';
import { useBundle, useProjectActions } from '@entities/project';
import type { AreaPlanRequest } from '../model/area-plan-request';
import { conceptChanged, draftTarget, draftTemporary, initialStageDraft, NEW_STAGE, type AreaStageDraft } from '../model/area-stage-draft';

type UseAreaStagePlanParams = { request: AreaPlanRequest; onDone: () => void };

const NO_CONCEPTS: never[] = [];
const STAGE_NAME_REQUIRED = 'The new stage needs a name.';

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useAreaStagePlan = ({ request, onDone }: UseAreaStagePlanParams) => {
  const bundle = useBundle();
  const { planArea } = useProjectActions();
  const concepts = bundle?.concepts ?? NO_CONCEPTS;
  const [draft, setDraft] = useState<AreaStageDraft>(() => initialStageDraft(concepts, request));
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entry = { kind: request.entry.kind, id: request.entry.id };
  const target = draftTarget(draft, request.label);
  const temporary = draftTemporary(concepts, draft, request.ownTemporary);
  const stageNameError = draft.stage === NEW_STAGE && !draft.stageName.trim() ? STAGE_NAME_REQUIRED : null;

  const planned = useMemo(
    () => (bundle && !stageNameError ? planAreaStage(bundle, { entry, name: request.label, target, temporary }) : null),
    [bundle, stageNameError, temporary, entry.kind, entry.id, request.label, target.concept, target.conceptName, target.stage, target.newStage],
  );

  const send = async (input: Parameters<typeof planArea>[0]) => {
    setIsPending(true);
    setError(null);
    try {
      await planArea(input);
      onDone();
    } catch (failure) {
      setError(messageOf(failure));
      setIsPending(false);
    }
  };

  const submit = () => {
    if (stageNameError || !planned || planned.error != null) return;
    return send({ entry, name: request.label, ...target, ...(temporary === undefined ? {} : { temporary }) });
  };

  const update = (patch: Partial<AreaStageDraft>) =>
    setDraft((current) => ({ ...(patch.concept != null && patch.concept !== current.concept ? conceptChanged(concepts, current, patch.concept) : current), ...patch }));

  return {
    concepts,
    draft,
    planned,
    stageNameError,
    isPending,
    error,
    update,
    submit,
    remove: () => send({ entry, remove: true }),
  };
};

export type AreaStagePlanModel = ReturnType<typeof useAreaStagePlan>;
