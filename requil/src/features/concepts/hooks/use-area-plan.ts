import { useMemo, useState, type FormEvent } from 'react';
import { planAreaConcept, resolveAreaMember } from '@core/concepts';
import type { KindDef } from '@core/model';
import { useBundle, useProjectActions, useSwitchEngine } from '@entities/project';
import { arrangeCreateFields, buildEditorFields, buildEntityData, idLabel, type Draft, type DraftErrors, type DraftValue } from '@features/entity-editor';
import { INITIAL_TARGET, targetInput, type AreaPlanRequest, type AreaTargetDraft } from '../model/area-plan-request';

type UseAreaPlanParams = { request: AreaPlanRequest; onDone: () => void };

const STATE_KEY = 'state';
const PATH_SEPARATOR = '.';

const requiredObjectKeys = (kind: KindDef) => Object.entries(kind.fields).filter(([, def]) => def.type === 'object' && def.required).map(([key]) => key);

const isUnderRequired = (key: string, objects: string[]) => objects.some((object) => key.startsWith(`${object}${PATH_SEPARATOR}`));

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useAreaPlan = ({ request, onDone }: UseAreaPlanParams) => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const { createAreaConcept, revealConcept } = useProjectActions();
  const [name, setName] = useState(request.label);
  const [target, setTarget] = useState<AreaTargetDraft>(INITIAL_TARGET);
  const [draft, setDraft] = useState<Draft>({});
  const [errors, setErrors] = useState<DraftErrors>({});
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = engine?.config ?? null;
  const switchKind = config ? (bundle?.kinds[config.kind] ?? null) : null;
  const input = { name, entry: request.entry, members: request.members, ...targetInput(target, name) };
  const planned = useMemo(() => {
    if (!bundle) return null;
    return planAreaConcept(bundle, {
      name,
      entry: resolveAreaMember(bundle, request.entry),
      members: request.members.map((member) => resolveAreaMember(bundle, member)),
      target: { concept: input.concept, conceptName: input.conceptName, stage: input.stage, newStage: input.newStage },
    });
  }, [bundle, request, name, input.concept, input.conceptName, input.stage, input.newStage]);

  const switchFields = useMemo(() => {
    if (!bundle || !config || !switchKind) return [];
    const skipped = new Set([config.fields.name, config.fields.default]);
    return buildEditorFields({ bundle, kind: switchKind, stateKey: STATE_KEY, optionLabel: idLabel }).filter((field) => !skipped.has(field.key));
  }, [bundle, config, switchKind]);
  const needsSwitch = !!planned?.plan?.newSwitch;
  const arranged = useMemo(() => {
    if (!switchKind) return { fields: [], moreFields: [] };
    const objects = requiredObjectKeys(switchKind);
    return arrangeCreateFields(switchFields, new Set(switchFields.filter((field) => isUnderRequired(field.key, objects)).map((field) => field.key)));
  }, [switchFields, switchKind]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (planned?.error != null) return;
    const built = needsSwitch ? buildEntityData(switchFields, draft) : { data: {}, errors: {} };
    setErrors(built.errors);
    if (Object.keys(built.errors).length) return;
    setIsPending(true);
    setError(null);
    try {
      const created = await createAreaConcept({ ...input, ...(needsSwitch ? { fields: built.data } : {}) });
      revealConcept(created.id, created.stageId);
      onDone();
    } catch (failure) {
      setError(messageOf(failure));
      setIsPending(false);
    }
  };

  return {
    concepts: bundle?.concepts ?? [],
    switchKindName: switchKind?.name ?? config?.kind ?? '',
    name,
    target,
    planned,
    needsSwitch,
    fields: arranged.fields,
    moreFields: arranged.moreFields,
    draft,
    errors,
    isPending,
    error,
    setName,
    updateTarget: (patch: Partial<AreaTargetDraft>) => setTarget((current) => ({ ...current, ...patch })),
    handleFieldChange: (key: string, value: DraftValue) => setDraft((current) => ({ ...current, [key]: value })),
    handleSubmit,
  };
};

export type AreaPlanModel = ReturnType<typeof useAreaPlan>;
