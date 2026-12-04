import { collectArea } from '@core/concepts';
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

export const collectEntityArea = (bundle: Bundle, kind: string, id: string): EntityArea | null => {
  const entities = bundle.entities[kind] ?? [];
  const entry = entities.find((entity) => entity.id === id);
  if (!entry) return null;
  const byId = new Map(entities.map((entity) => [entity.id, entity]));
  const field = childrenField(bundle, kind);
  const scopeFields = scopeFieldsOf(bundle, kind);
  const childrenOf = (entity: Entity) => (field ? childIds(entity, field).flatMap((childId) => byId.get(childId) ?? []) : []);
  const isBoundary = (entity: Entity) => scopeFields.some((scope) => readPath(entity.data, scope) === true);
  const { members, nested } = collectArea({ entry, childrenOf, isBoundary });
  const toInput = (entity: Entity): AreaNodeInput => ({ kind, id: entity.id });
  return { entry: toInput(entry), members: members.map(toInput), nested, title: entityTitle(bundle, entry) };
};
