import { useMemo, useState } from 'react';
import { planAreaConcept, resolveAreaMember, type AreaTarget } from '@core/concepts';
import { useBundle, useProjectActions, useSwitchEngine } from '@entities/project';
import { buildEntityData, idLabel, type Draft, type DraftErrors, type DraftValue } from '@features/entity-editor';
import type { AreaPlanRequest } from '../model/area-plan-request';
import { requiredEmptyObjects, switchEditorFields, switchFieldDraft } from '../model/area-switch-fields';

type UseAreaSwitchParams = { request: AreaPlanRequest; target: AreaTarget; onDone: () => void };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useAreaSwitch = ({ request, target, onDone }: UseAreaSwitchParams) => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const { createAreaConcept, revealConcept } = useProjectActions();
  const config = engine?.config ?? null;
  const switchKind = config ? (bundle?.kinds[config.kind] ?? null) : null;
  const [name, setName] = useState(request.label);
  const arranged = useMemo(() => (bundle && config && switchKind ? switchEditorFields({ bundle, config, kind: switchKind, optionLabel: idLabel }) : null), [bundle, config, switchKind]);
  const [draft, setDraft] = useState<Draft>(() => (arranged ? switchFieldDraft(arranged.all, request.label) : {}));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const planned = useMemo(() => {
    if (!bundle) return null;
    return planAreaConcept(bundle, {
      name,
      entry: resolveAreaMember(bundle, request.entry),
      members: request.members.map((member) => resolveAreaMember(bundle, member)),
      target,
    });
  }, [bundle, request, name, target.concept, target.conceptName, target.stage, target.newStage]);
  const needsSwitch = !!planned?.plan?.newSwitch;

  const submit = async () => {
    if (planned?.error != null || !arranged) return;
    const built = needsSwitch ? buildEntityData(arranged.all, draft) : { data: {}, errors: {} };
    setErrors(built.errors);
    if (Object.keys(built.errors).length) return;
    const fields = switchKind ? { ...requiredEmptyObjects(switchKind, built.data), ...built.data } : built.data;
    setIsPending(true);
    setError(null);
    try {
      const created = await createAreaConcept({ name, entry: request.entry, members: request.members, ...target, ...(needsSwitch ? { fields } : {}) });
      revealConcept(created.id, created.stageId);
      onDone();
    } catch (failure) {
      setError(messageOf(failure));
      setIsPending(false);
    }
  };

  return {
    switchKindName: switchKind?.name ?? config?.kind ?? '',
    name,
    planned,
    needsSwitch,
    fields: arranged?.required ?? [],
    moreFields: arranged?.optional ?? [],
    draft,
    errors,
    isPending,
    error,
    setName,
    handleFieldChange: (key: string, value: DraftValue) => setDraft((current) => ({ ...current, [key]: value })),
    submit,
  };
};

export type AreaSwitchModel = ReturnType<typeof useAreaSwitch>;
