import type { EntityData } from '@core/model';
import { kindObjectDef } from '@core/data';
import { entityScope, render, resolvePath, type TemplateScope } from '@core/template';

import type { Template } from '@core/views';
import type { DetailsContext } from './details-model.types';

export type DetailsSubject = { kind: string; id: string; data: EntityData; scope: TemplateScope };

const withVars = (scope: TemplateScope, vars: Record<string, unknown>): TemplateScope => ({ ...scope, vars: { ...scope.vars, ...vars } });

const subjectVars = (context: DetailsContext, kind: string, id: string): Record<string, unknown> => ({
  id,
  kind: context.bundle.kinds[kind]?.name ?? kind,
  cost: context.engine.cost(id).label,
});

export const findSubject = (context: DetailsContext, kind: string, id: string): DetailsSubject | null => {
  const { bundle, engine, switchState } = context;
  const entity = (bundle.entities[kind] ?? []).find((item) => item.id === id);
  if (entity) return { kind, id, data: entity.data, scope: withVars(entityScope(bundle, entity), subjectVars(context, kind, id)) };
  const effective = engine.effective(switchState, kind).find((item) => item.id === id);
  if (!effective) return null;
  const scope: TemplateScope = { value: effective.data, def: kindObjectDef(bundle, kind), entity: effective.entity };
  return { kind, id, data: effective.data, scope: withVars(scope, subjectVars(context, kind, id)) };
};

export const renderIn = (context: DetailsContext, template: Template, scope: TemplateScope): string =>
  render(template, { bundle: context.bundle, scope });

export const valueAt = (context: DetailsContext, scope: TemplateScope, path: string): unknown => resolvePath(context.bundle, scope, path);

export const listAt = (context: DetailsContext, scope: TemplateScope, path: string): unknown[] => {
  const value = valueAt(context, scope, path);
  return Array.isArray(value) ? value : [];
};

export const textOf = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};
