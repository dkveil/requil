import { embeddedId as embeddedIdOf, isRecord, readList, readListMap, readPath } from '@core/data';
import type { Entity, EntityData } from '@core/model';

import type { SwitchContext } from './switch-context';
import type { SwitchState } from './switch-state';
import type { Overlay } from './switches-config.schema';

export type EffectiveItem = { value: unknown; by?: string; removedBy?: string };

export type EffectiveEntity = {
  id: string;
  kind: string;
  data: EntityData;
  entity?: Entity;
  addedBy?: string;
  lists: Record<string, EffectiveItem[]>;
};

export type EffectiveByKind = Record<string, EffectiveEntity[]>;

const overlayLists = (overlay: Overlay): string[] =>
  overlay.op === 'add' || overlay.op === 'merge' ? overlay.lists : [overlay.list];

export const trackedLists = (overlays: Overlay[], kind: string): string[] => [
  ...new Set(overlays.filter((overlay) => overlay.kind === kind).flatMap(overlayLists)),
];

const wrapItems = (data: unknown, list: string, by?: string): EffectiveItem[] =>
  readList(data, list).map((value) => (by ? { value, by } : { value }));

const embeddedId = (context: SwitchContext, kind: string, data: unknown): string => embeddedIdOf(context.bundle, kind, data);

const baseEntities = (context: SwitchContext, kind: string, lists: string[]): EffectiveEntity[] =>
  (context.bundle.entities[kind] ?? []).map((entity) => ({
    id: entity.id,
    kind,
    data: entity.data,
    entity,
    lists: Object.fromEntries(lists.map((list) => [list, wrapItems(entity.data, list)])),
  }));

const asData = (value: unknown): EntityData => (isRecord(value) ? value : {});

const applyAdd = (context: SwitchContext, result: EffectiveByKind, overlay: Overlay & { op: 'add' }, switchEntity: Entity) => {
  const lists = trackedLists(context.config.overlays, overlay.kind);
  const target = result[overlay.kind] ?? [];
  for (const embedded of readList(switchEntity.data, overlay.source)) {
    target.push({
      id: embeddedId(context, overlay.kind, embedded),
      kind: overlay.kind,
      data: asData(embedded),
      addedBy: switchEntity.id,
      lists: Object.fromEntries(
        lists.map((list) => [list, wrapItems(embedded, list, overlay.stamp.includes(list) ? switchEntity.id : undefined)]),
      ),
    });
  }
  result[overlay.kind] = target;
};

type MergeOverlay = Overlay & { op: 'merge' };

type MergeSource = { id: string; data: unknown; by?: string; entity?: Entity };

const mergeInto = (context: SwitchContext, target: EffectiveEntity[], overlay: MergeOverlay, source: MergeSource) => {
  const existing = target.find((item) => item.id === source.id);
  const current: EffectiveEntity = existing ?? {
    id: source.id,
    kind: overlay.kind,
    data: asData(source.data),
    entity: source.entity,
    lists: Object.fromEntries(trackedLists(context.config.overlays, overlay.kind).map((list) => [list, []])),
  };
  for (const list of overlay.lists) current.lists[list] = [...(current.lists[list] ?? []), ...wrapItems(source.data, list, source.by)];
  if (!existing) target.push(current);
};

const applyMerge = (context: SwitchContext, result: EffectiveByKind, overlay: MergeOverlay, switchEntity: Entity) => {
  const target = result[overlay.kind] ?? [];
  for (const embedded of readList(switchEntity.data, overlay.source)) {
    mergeInto(context, target, overlay, { id: embeddedId(context, overlay.kind, embedded), data: embedded, by: switchEntity.id });
  }
  result[overlay.kind] = target;
};

const findTarget = (result: EffectiveByKind, kind: string, id: string): EffectiveEntity | undefined =>
  (result[kind] ?? []).find((item) => item.id === id);

const applyExtend = (result: EffectiveByKind, overlay: Overlay & { op: 'extend' }, switchEntity: Entity) => {
  for (const [targetId, items] of readListMap(switchEntity.data, overlay.source)) {
    const target = findTarget(result, overlay.kind, targetId);
    if (!target) continue;
    target.lists[overlay.list] = [...(target.lists[overlay.list] ?? []), ...items.map((value) => ({ value, by: switchEntity.id }))];
  }
};

const applyRemove = (result: EffectiveByKind, overlay: Overlay & { op: 'remove' }, switchEntity: Entity) => {
  for (const [targetId, values] of readListMap(switchEntity.data, overlay.source)) {
    const target = findTarget(result, overlay.kind, targetId);
    if (!target) continue;
    target.lists[overlay.list] = (target.lists[overlay.list] ?? []).map((item) =>
      values.includes(readPath(item.value, overlay.match)) ? { ...item, removedBy: switchEntity.id } : item,
    );
  }
};

const isMergeOverlay = (overlay: Overlay): overlay is MergeOverlay => overlay.op === 'merge';

const mergedBase = (context: SwitchContext, overlay: MergeOverlay): EffectiveEntity[] => {
  const target: EffectiveEntity[] = [];
  for (const entity of context.bundle.entities[overlay.kind] ?? []) {
    mergeInto(context, target, overlay, { id: entity.id, data: entity.data, entity });
  }
  return target;
};

const initialEntities = (context: SwitchContext): EffectiveByKind => {
  const kinds = [...new Set(context.config.overlays.map((overlay) => overlay.kind))];
  const result: EffectiveByKind = {};
  for (const kind of kinds) {
    const mergeOverlay = context.config.overlays.filter(isMergeOverlay).find((overlay) => overlay.kind === kind);
    result[kind] = mergeOverlay
      ? mergedBase(context, mergeOverlay)
      : baseEntities(context, kind, trackedLists(context.config.overlays, kind));
  }
  return result;
};

export const enabledSwitches = (context: SwitchContext, state: SwitchState): Entity[] =>
  context.switches.filter((entity) => state.values[entity.id]);

export const computeEffective = (context: SwitchContext, state: SwitchState): EffectiveByKind => {
  const result = initialEntities(context);
  const enabled = enabledSwitches(context, state);
  for (const switchEntity of enabled) {
    for (const overlay of context.config.overlays) {
      if (overlay.op === 'add') applyAdd(context, result, overlay, switchEntity);
      if (overlay.op === 'merge') applyMerge(context, result, overlay, switchEntity);
    }
  }
  for (const switchEntity of enabled) {
    for (const overlay of context.config.overlays) {
      if (overlay.op === 'extend') applyExtend(result, overlay, switchEntity);
      if (overlay.op === 'remove') applyRemove(result, overlay, switchEntity);
    }
  }
  return result;
};
