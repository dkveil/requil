import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { titleFieldOf } from '@core/data';
import type { EntityData } from '@core/model';
import { useProjectActions } from '@entities/project';
import { uniqueSlug } from '@shared/lib/slugify';
import type { TreeNode } from '../model/build-tree-nodes';
import type { StepPlace } from '../model/step-places';
import type { TreeModel } from '../model/tree-model';
import { defaultVariant } from './use-add-step';

type UseAddTransitionParams = { model: TreeModel; place: StepPlace; onCreated: (kind: string, id: string) => void };

export type TransitionTarget = { id: string; label: string; anchor: string; node: TreeNode };

const MAX_TARGETS = 60;
const STEP_BY_KEY: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

const targetsOf = (model: TreeModel, from: TreeNode | null): TransitionTarget[] =>
  model.everyNode.flatMap((node) => {
    const label = model.indexLabel(node) || model.title(node);
    const anchor = model.anchorOf(node);
    if (node === from || model.isRef(node) || !label || (!anchor && !node.entity)) return [];
    return [{ id: node.id, label, anchor, node }];
  });

export const useAddTransition = ({ model, place, onCreated }: UseAddTransitionParams) => {
  const { createTreeStep } = useProjectActions();
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const all = useMemo(() => targetsOf(model, place.from), [model, place.from]);
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => all.filter((target) => !needle || target.label.toLowerCase().includes(needle)).slice(0, MAX_TARGETS), [all, needle]);
  const active = matches.find((target) => target.id === chosen) ?? matches[0] ?? null;
  const kind = place.kinds[0] ?? '';
  const anchorField = model.config.anchors?.field ?? '';
  const gotoField = model.config.anchors?.goto ?? '';

  const dataFor = (target: TransitionTarget, anchor: string): EntityData => {
    const kindDef = model.bundle.kinds[kind];
    const titleKey = kindDef ? titleFieldOf(kindDef) : null;
    const variantKey = model.config.variant?.field;
    const variant = variantKey ? defaultVariant(model, kind, true) : '';
    const needsTitle = !!titleKey && !!kindDef?.fields[titleKey]?.required;
    const parentRef = place.parentRef ? { [place.parentRef.field]: place.parentRef.id } : {};
    return {
      ...place.preset,
      ...(needsTitle && titleKey ? { [titleKey]: `${model.config.labels.transition}: ${target.label}` } : {}),
      ...(variantKey && variant ? { [variantKey]: variant } : {}),
      [gotoField]: anchor,
      ...parentRef,
    };
  };

  const newAnchor = (target: TransitionTarget) => {
    const taken = new Set(model.everyNode.map(model.anchorOf).filter(Boolean));
    return uniqueSlug(target.label, taken);
  };

  const submit = async (target: TransitionTarget | null) => {
    if (!target || !gotoField || !anchorField) return;
    const anchor = target.anchor || newAnchor(target);
    const entityId = target.node.entity?.id ?? target.id;
    const targetAnchor = target.anchor ? {} : { targetAnchor: { kind: target.node.kind, id: entityId, field: anchorField, value: anchor } };
    setIsPending(true);
    setError(null);
    try {
      const created = await createTreeStep({ kind, data: dataFor(target, anchor), ...(place.parent ? { parent: place.parent } : {}), ...targetAnchor });
      onCreated(created.kind, created.id);
    } catch (failure) {
      setError(messageOf(failure));
      setIsPending(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const step = STEP_BY_KEY[event.key];
    if (!step || !matches.length) return;
    event.preventDefault();
    const index = active ? matches.indexOf(active) : -1;
    setChosen(matches[(index + step + matches.length) % matches.length]?.id ?? '');
  };

  return {
    query,
    matches,
    active,
    isPending,
    error,
    setQuery,
    choose: setChosen,
    handleKeyDown,
    handleSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submit(active);
    },
  };
};
