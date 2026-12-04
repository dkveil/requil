import { useMemo, useState, type FormEvent } from 'react';
import type { Bundle, CreateViewInput, ViewDef } from '@core/model';
import { boardFieldOf, tabGroupNames } from '@core/views';
import { useBundle, useProjectActions } from '@entities/project';
import type { ViewTypeOption } from '../model/view-type-options';

type UseNewViewFormParams = { option: ViewTypeOption; onDone: () => void };

export type SourceOption = { value: string; label: string };

const ADDRESS_SEPARATOR = '/';
const FIRST_NAME_SUFFIX = 2;

const defaultName = (label: string, views: ViewDef[]) => {
  const taken = new Set(views.map((view) => view.name));
  if (!taken.has(label)) return label;
  let suffix = FIRST_NAME_SUFFIX;
  while (taken.has(`${label} ${suffix}`)) suffix += 1;
  return `${label} ${suffix}`;
};

const titleOf = (data: Record<string, unknown>, id: string) => {
  const title = data.name ?? data.title;
  return typeof title === 'string' && title ? title : id;
};

const sourceOptions = (bundle: Bundle | null): SourceOption[] =>
  Object.entries(bundle?.entities ?? {}).flatMap(([kind, entities]) =>
    entities.map((entity) => ({
      value: `${kind}${ADDRESS_SEPARATOR}${entity.id}`,
      label: `${bundle?.kinds[kind]?.name ?? kind}: ${titleOf(entity.data, entity.id)}`,
    })),
  );

const toAddress = (value: string) => {
  const [kind = '', ...rest] = value.split(ADDRESS_SEPARATOR);
  return { kind, id: rest.join(ADDRESS_SEPARATOR) };
};

export const useNewViewForm = ({ option, onDone }: UseNewViewFormParams) => {
  const bundle = useBundle();
  const { createView } = useProjectActions();
  const kinds = useMemo(() => Object.values(bundle?.kinds ?? {}), [bundle]);
  const sources = useMemo(() => sourceOptions(bundle), [bundle]);
  const groups = useMemo(() => tabGroupNames(bundle?.views ?? []), [bundle]);
  const [tabGroup, setTabGroup] = useState('');
  const [name, setName] = useState(() => defaultName(option.label, bundle?.views ?? []));
  const [kindIds, setKindIds] = useState(() => (option.needs === 'kind' ? [(kinds.find(boardFieldOf) ?? kinds[0])?.id ?? ''] : kinds.map((kind) => kind.id)));
  const [source, setSource] = useState(() => sources[0]?.value ?? '');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectKind = (kindId: string) => setKindIds([kindId]);

  const toggleKind = (kindId: string) =>
    setKindIds((current) => (current.includes(kindId) ? current.filter((id) => id !== kindId) : [...current, kindId]));

  const buildInput = (): CreateViewInput => {
    const base = { type: option.type, name: name.trim(), ...(tabGroup.trim() ? { tabGroup: tabGroup.trim() } : {}) };
    if (option.needs === 'kinds' || option.needs === 'kind') return { ...base, kinds: kinds.map((kind) => kind.id).filter((id) => kindIds.includes(id)) };
    if (option.needs === 'source') return { ...base, source: toAddress(source) };
    return base;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if ((option.needs === 'kinds' || option.needs === 'kind') && !kindIds.filter(Boolean).length) {
      setError('Choose at least one kind.');
      return;
    }
    setIsPending(true);
    setError(null);
    try {
      await createView(buildInput());
      onDone();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setIsPending(false);
    }
  };

  return { name, kinds, kindIds, sources, source, groups, tabGroup, isPending, error, setName, toggleKind, selectKind, setSource, setTabGroup, handleSubmit };
};
