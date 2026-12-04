import { parseWikilinks, type ProjectIndex } from '@core/index';
import type { TemplateNode } from '@shared/lib/html-card';
import { markdownNodes } from '@shared/lib/markdown';

import { linkSegment, type WikiSegment } from './wiki-segments';

export type LinkSegment = Exclude<WikiSegment, { type: 'text' }>;

export type MarkdownModel = { isBlock: boolean; isPlain: boolean; nodes: TemplateNode[]; links: LinkSegment[] };

const PLACEHOLDER_OPEN = '';
const PLACEHOLDER_CLOSE = '';
export const PLACEHOLDER_PATTERN = /(\d+)/g;
const NEWLINE_PATTERN = /\n/;

const placeholder = (position: number) => `${PLACEHOLDER_OPEN}${position}${PLACEHOLDER_CLOSE}`;

export const isMultiline = (text: string) => NEWLINE_PATTERN.test(text.trim());

const protect = (text: string) => {
  const links = parseWikilinks(text);
  let source = '';
  let cursor = 0;
  links.forEach((link, position) => {
    source += text.slice(cursor, link.start) + placeholder(position);
    cursor = link.end;
  });
  return { source: source + text.slice(cursor), links };
};

const isOnlyText = (nodes: TemplateNode[], source: string) => {
  const [only] = nodes;
  return nodes.length === 1 && only?.type === 'text' && only.text === source;
};

export const buildMarkdownModel = (index: ProjectIndex | null, text: string): MarkdownModel => {
  const isBlock = isMultiline(text);
  const { source, links } = protect(isBlock ? text.trim() : text);
  const nodes = markdownNodes(source, !isBlock);
  const segments = links.map((link) => linkSegment(index, link.target, link.label) as LinkSegment);
  return { isBlock, isPlain: !isBlock && (!nodes.length || isOnlyText(nodes, source)), nodes, links: segments };
};
