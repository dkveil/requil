import type { Bundle, Entity, FieldDef } from '@core/model';
import { defAtPath, findReferenced, itemDef } from '@core/data';
import { entityScope, resolvePath, type TemplateScope } from '@core/template';

const ITEM_VARIABLE = 'item';

export const withVars = (scope: TemplateScope, vars: Record<string, unknown>): TemplateScope => ({ ...scope, vars: { ...scope.vars, ...vars } });

export const findSourceEntity = (bundle: Bundle, kind: string, id: string): Entity | null =>
  (bundle.entities[kind] ?? []).find((entity) => entity.id === id) ?? null;

const entityItem = (bundle: Bundle, entity: Entity | null | undefined, parent: TemplateScope): TemplateScope | null =>
  entity ? withVars(entityScope(bundle, entity, parent), { [ITEM_VARIABLE]: entity.data }) : null;

const toItemScope = (bundle: Bundle, parent: TemplateScope, def: FieldDef | undefined, value: unknown): TemplateScope | null => {
  if (def?.type === 'children') return typeof value === 'string' ? entityItem(bundle, findSourceEntity(bundle, def.kind, value), parent) : null;
  const elementDef = itemDef(def);
  if (elementDef?.type === 'ref') return entityItem(bundle, findReferenced(bundle, elementDef, value), parent);
  return { value, def: elementDef, parent, vars: { [ITEM_VARIABLE]: value } };
};

export const resolveItems = (bundle: Bundle, scope: TemplateScope, path: string): TemplateScope[] => {
  const value = resolvePath(bundle, scope, path);
  if (!Array.isArray(value)) return [];
  const def = defAtPath(scope.def, path);
  return value.map((item) => toItemScope(bundle, scope, def, item)).filter((item): item is TemplateScope => !!item);
};
