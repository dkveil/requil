import type { Bundle } from '@core/model';
import { defAtPath, itemDef, kindObjectDef } from '@core/data';
import { render, type TemplateScope, type TemplateSource } from '@core/template';
import type { GraphNode } from './graph-model.types';

export const nodeScope = (bundle: Bundle, node: GraphNode): TemplateScope => ({
  value: node.data,
  def: kindObjectDef(bundle, node.kind),
  entity: node.entity,
  vars: { id: node.id },
});

export const itemScope = (bundle: Bundle, node: GraphNode, list: string, value: unknown): TemplateScope => {
  const parent = nodeScope(bundle, node);
  return { value, def: itemDef(defAtPath(parent.def, list)), parent };
};

export const renderText = (bundle: Bundle, scope: TemplateScope, template: TemplateSource) => render(template, { bundle, scope });

export const itemLabel = (bundle: Bundle, scope: TemplateScope, template?: TemplateSource) => {
  if (template) return renderText(bundle, scope, template);
  const { value } = scope;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};
