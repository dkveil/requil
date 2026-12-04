import { createElement, type ReactNode } from 'react';

import type { TemplateElement, TemplateNode } from '@shared/lib/html-card';

import { type LinkSegment, PLACEHOLDER_PATTERN } from '../model/markdown-model';
import { WikiLink } from './wiki-link';

export type MarkdownContext = { links: LinkSegment[]; brokenTitle: string; onOpen: (kind: string, id: string) => void };

const VOID_TAGS = new Set(['br', 'hr', 'img', 'col']);
const TABLE_TAGS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr', 'colgroup']);
const PROP_NAMES: Record<string, string> = { class: 'className', colspan: 'colSpan', rowspan: 'rowSpan', datetime: 'dateTime' };
const SKIPPED_ATTRIBUTES = new Set(['style']);
const KEPT_CLASS_PATTERN = /^(bp-md-[a-z-]+|language-[\w-]+)$/;
const LINK_TAG = 'a';
const EXTERNAL_LINK_PROPS = { target: '_blank', rel: 'noopener noreferrer' };

const keptClasses = (value: string) =>
  value
    .split(/\s+/)
    .filter((name) => KEPT_CLASS_PATTERN.test(name))
    .join(' ');

const propsOf = (element: TemplateElement, key: number): Record<string, unknown> => {
  const props: Record<string, unknown> = { key };
  for (const { name, value } of element.attributes) {
    if (SKIPPED_ATTRIBUTES.has(name)) continue;
    const prop = PROP_NAMES[name] ?? name;
    const shown = name === 'class' ? keptClasses(value) : value;
    if (shown) props[prop] = shown;
  }
  return element.tag === LINK_TAG ? { ...props, ...EXTERNAL_LINK_PROPS } : props;
};

const textParts = (text: string, context: MarkdownContext, key: number): ReactNode[] => {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(PLACEHOLDER_PATTERN)) {
    if (match.index > cursor) parts.push(text.slice(cursor, match.index));
    const segment = context.links[Number(match[1])];
    if (segment) parts.push(<WikiLink key={`${key}-${match.index}`} segment={segment} brokenTitle={context.brokenTitle} onOpen={context.onOpen} />);
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) parts.push(text.slice(cursor));
  return parts;
};

const childrenOf = (element: TemplateElement, context: MarkdownContext) => {
  const children = TABLE_TAGS.has(element.tag) ? element.children.filter((child) => child.type !== 'text' || child.text.trim()) : element.children;
  return renderMarkdownNodes(children, context);
};

export const renderMarkdownNodes = (nodes: TemplateNode[], context: MarkdownContext): ReactNode[] =>
  nodes.flatMap((node, key) => {
    if (node.type === 'text') return textParts(node.text, context, key);
    const props = propsOf(node, key);
    if (VOID_TAGS.has(node.tag)) return [createElement(node.tag, props)];
    return [createElement(node.tag, props, ...childrenOf(node, context))];
  });
