import { collectArea, createPlanResolver } from '@core/concepts';
import { childIds, childrenField, readPath, titleFieldOf } from '@core/data';
import type { AreaNodeInput, Bundle, Entity } from '@core/model';
import { parseTreeViewConfig } from './tree-view.schema';

export type EntityArea = { entry: AreaNodeInput; members: AreaNodeInput[]; nested: Entity[]; title: string };

const TREE_VIEW_TYPE = 'tree';

const scopeFieldsOf = (bundle: Bundle, kind: string) =>
  bundle.views.flatMap((view) => {
    if (view.type !== TREE_VIEW_TYPE) return [];
    const { config } = parseTreeViewConfig(view);
    const field = config?.scope?.field;
    return field && config.kinds.some((entry) => entry.kind === kind) ? [field] : [];
  });

export const entityTitle = (bundle: Bundle, entity: Entity) => {
  const kind = bundle.kinds[entity.kind];
  const field = kind ? titleFieldOf(kind) : null;
  const title = field ? readPath(entity.data, field) : null;
  return typeof title === 'string' && title.trim() ? title.trim() : entity.id;
};

type AreaBoundary = (entity: Entity) => boolean;

const collectWith = (bundle: Bundle, kind: string, id: string, boundaryOf: (bundle: Bundle, kind: string) => AreaBoundary): EntityArea | null => {
  const entities = bundle.entities[kind] ?? [];
  const entry = entities.find((entity) => entity.id === id);
  if (!entry) return null;
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const field = childrenField(bundle, kind);
  const childrenOf = (entity: Entity) => (field ? childIds(entity, field).flatMap((childId) => byId.get(childId) ?? []) : []);
  const { members, nested } = collectArea({ entry, childrenOf, isBoundary: boundaryOf(bundle, kind) });
  const toInput = (entity: Entity): AreaNodeInput => ({ kind, id: entity.id });
  return { entry: toInput(entry), members: members.map(toInput), nested, title: entityTitle(bundle, entry) };
};

const scopeBoundary = (bundle: Bundle, kind: string): AreaBoundary => {
  const scopeFields = scopeFieldsOf(bundle, kind);
  return (entity) => scopeFields.some((scope) => readPath(entity.data, scope) === true);
};

const planBoundary = (bundle: Bundle): AreaBoundary => {
  const resolve = createPlanResolver(bundle);
  return (entity) => !!resolve([entity.data]);
};

export const collectEntityArea = (bundle: Bundle, kind: string, id: string): EntityArea | null => collectWith(bundle, kind, id, scopeBoundary);

export const collectEntityPlanArea = (bundle: Bundle, kind: string, id: string): EntityArea | null => collectWith(bundle, kind, id, planBoundary);
