import { useMemo, useState, type FormEvent } from 'react';
import { titleFieldOf } from '@core/data';
import type { EntityData } from '@core/model';
import { useProjectActions } from '@entities/project';
import { buildEditorFields, buildEntityData, createDraft, idLabel, type Draft, type DraftErrors, type DraftValue, type EditorField } from '@features/entity-editor';
import { indexFieldOf, type StepPlace } from '../model/step-places';
import type { TreeModel } from '../model/tree-model';

type UseAddStepParams = { model: TreeModel; place: StepPlace; onCreated: (kind: string, id: string) => void };

const STATE_KEY = 'state';

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const mostCommon = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] ?? '';
};

export const defaultVariant = (model: TreeModel, kind: string, isTransition: boolean) =>
  mostCommon(model.everyNode.filter((node) => node.kind === kind && model.isRef(node) === isTransition).map(model.variantOf).filter(Boolean));

const pickFields = (model: TreeModel, kind: string, isRoot: boolean): EditorField[] => {
  const kindDef = model.bundle.kinds[kind];
  if (!kindDef) return [];
  const all = buildEditorFields({ bundle: model.bundle, kind: kindDef, stateKey: STATE_KEY, optionLabel: idLabel });
  const titleKey = titleFieldOf(kindDef);
  const variantKey = model.config.variant?.field ?? '';
  const indexKey = isRoot ? indexFieldOf(model, kind) : null;
  const leading = [...new Set([titleKey, variantKey, indexKey])].filter((key): key is string => !!key);
  const byKey = (key: string) => all.find((field) => field.key === key);
  const first = leading.flatMap((key) => byKey(key) ?? []).map((field) => (field.key === titleKey ? { ...field, required: true } : field));
  const required = all.filter((field) => field.required && !leading.includes(field.key) && field.key !== model.config.children);
  return [...first, ...required];
};

export const useAddStep = ({ model, place, onCreated }: UseAddStepParams) => {
  const { createTreeStep } = useProjectActions();
  const [kind, setKind] = useState(place.kinds[0] ?? '');
  const isRoot = place.mode === 'root';
  const fields = useMemo(() => pickFields(model, kind, isRoot), [model, kind, isRoot]);
  const variantKey = model.config.variant?.field ?? '';
  const [draft, setDraft] = useState<Draft>(() => createDraft(fields, { ...place.preset, ...(variantKey ? { [variantKey]: defaultVariant(model, kind, false) } : {}) }));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dataOf = (built: EntityData): EntityData => {
    const kindDef = model.bundle.kinds[kind];
    const titleKey = kindDef ? titleFieldOf(kindDef) : null;
    const indexKey = isRoot ? indexFieldOf(model, kind) : null;
    const withIndex = indexKey && titleKey && built[indexKey] == null ? { [indexKey]: built[titleKey] } : {};
    const parentRef = place.parentRef ? { [place.parentRef.field]: place.parentRef.id } : {};
    return { ...place.preset, ...built, ...withIndex, ...parentRef };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const built = buildEntityData(fields, draft);
    setErrors(built.errors);
    if (Object.keys(built.errors).length) return;
    setIsPending(true);
    setError(null);
    try {
      const created = await createTreeStep({ kind, data: dataOf(built.data), ...(place.parent ? { parent: place.parent } : {}), ...(place.orderAfter ? { orderAfter: place.orderAfter } : {}) });
      onCreated(created.kind, created.id);
    } catch (failure) {
      setError(messageOf(failure));
      setIsPending(false);
    }
  };

  return {
    kind,
    fields,
    draft,
    errors,
    isPending,
    error,
    setKind,
    handleChange: (key: string, value: DraftValue) => setDraft((current) => ({ ...current, [key]: value })),
    handleSubmit,
  };
};
