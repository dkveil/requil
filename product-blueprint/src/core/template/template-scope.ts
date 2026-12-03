import { kindObjectDef } from '@core/data';
import type { Bundle, Entity, FieldDef } from '@core/model';

export type TemplateScope = {
  value: unknown;
  def?: FieldDef;
  entity?: Entity;
  parent?: TemplateScope;
  vars?: Record<string, unknown>;
};

export const entityScope = (bundle: Bundle, entity: Entity, parent?: TemplateScope): TemplateScope => ({
  value: entity.data,
  def: kindObjectDef(bundle, entity.kind),
  entity,
  parent,
});
