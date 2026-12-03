import type { FieldDef } from '@core/model';
import { defAtPath, itemDef } from '@core/data';
import { type TemplateScope } from '@core/template';

import type { ListBlockConfig, TextBlockConfig } from '@core/views';
import type { DetailsBlock, DetailsContext, DetailsListItem } from './details-model.types';
import { type DetailsSubject, listAt, renderIn, textOf, valueAt } from './details-subject';

const SCALAR_TYPES: FieldDef['type'][] = ['string', 'text', 'number', 'boolean', 'enum', 'ref'];

export const headingBlocks = (title: string | undefined): DetailsBlock[] => (title ? [{ type: 'heading', text: title }] : []);

export const buildTextBlock = (context: DetailsContext, block: TextBlockConfig, scope: TemplateScope): DetailsBlock[] => {
  const text = renderIn(context, block.text, scope);
  if (block.hideEmpty && !text) return [];
  return [...headingBlocks(block.title), { type: 'paragraph', tag: block.tag, className: block.className, text }];
};

const listItems = (context: DetailsContext, block: ListBlockConfig, scope: TemplateScope): DetailsListItem[] => {
  const values = listAt(context, scope, block.field);
  const { item } = block;
  if (!item) return values.map((value) => ({ type: 'text', text: textOf(value) }));
  const def = itemDef(defAtPath(scope.def, block.field));
  return values.map((value) => {
    const itemScope: TemplateScope = { value, def, parent: scope };
    return { type: 'pair', bold: renderIn(context, item.bold, itemScope), text: renderIn(context, item.text, itemScope) };
  });
};

export const buildListBlock = (context: DetailsContext, block: ListBlockConfig, scope: TemplateScope): DetailsBlock[] => {
  const items = listItems(context, block, scope);
  if (block.hideEmpty && !items.length) return [];
  return [...headingBlocks(block.title), { type: 'list', className: block.className, items }];
};

export const buildSectionBlocks = (context: DetailsContext, subject: DetailsSubject): DetailsBlock[] =>
  (context.bundle.kinds[subject.kind]?.sections ?? []).flatMap((section): DetailsBlock[] => {
    const value = valueAt(context, subject.scope, section.field);
    if (section.type === 'text') {
      const text = textOf(value);
      return text ? [...headingBlocks(section.heading), { type: 'paragraph', tag: 'p', text }] : [];
    }
    const items = Array.isArray(value) ? value.map((item): DetailsListItem => ({ type: 'text', text: textOf(item) })) : [];
    return items.length ? [...headingBlocks(section.heading), { type: 'list', items }] : [];
  });

const sectionRoots = (context: DetailsContext, kind: string): Set<string> =>
  new Set((context.bundle.kinds[kind]?.sections ?? []).map((section) => section.field.split('.')[0] ?? ''));

export const buildScalarBlocks = (context: DetailsContext, subject: DetailsSubject, title: string, exclude: string[]): DetailsBlock[] => {
  const kind = context.bundle.kinds[subject.kind];
  if (!kind) return [];
  const skipped = new Set([...sectionRoots(context, subject.kind), ...exclude]);
  const items = Object.entries(kind.fields)
    .filter(([name, def]) => !skipped.has(name) && SCALAR_TYPES.includes(def.type))
    .map(([name]): DetailsListItem => ({ type: 'pair', bold: name, text: textOf(subject.data[name]) }))
    .filter((item) => item.type === 'pair' && !!item.text);
  return items.length ? [...headingBlocks(title), { type: 'list', items }] : [];
};
