import { kindObjectDef } from '@core/data';
import type { Bundle, Entity, KindDef } from '@core/model';
import { render, type TemplateScope, type TemplateSource } from '@core/template';

import type { IndexNode } from './index.types';
import { isVirtualNode, virtualSummary } from './virtual-nodes';

const MEANINGFUL_PATTERN = /[\p{L}\p{N}]/u;

export const summaryTemplateOf = (kind: KindDef | undefined): TemplateSource | null => {
  const source = kind?.summary;
  if (Array.isArray(source)) return source.length ? source : null;
  return source || null;
};

const nodeScope = (bundle: Bundle, node: IndexNode): TemplateScope => {
  const entity: Entity = { id: node.id, kind: node.kind, data: node.data, file: node.file };
  return { value: node.data, def: kindObjectDef(bundle, node.kind), entity };
};

export const summarizeNode = (bundle: Bundle, node: IndexNode): string => {
  if (isVirtualNode(node)) return virtualSummary(bundle, node);
  const template = summaryTemplateOf(bundle.kinds[node.kind]);
  if (!template) return '';
  const text = render(template, { bundle, scope: nodeScope(bundle, node) }).replace(/\s+/g, ' ').trim();
  return MEANINGFUL_PATTERN.test(text) ? text : '';
};
