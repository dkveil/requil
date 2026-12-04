import { baseAddress, parseAddress, parseWikilinks, resolveIndexLink, type ProjectIndex } from '@core/index';

import { addressTitle } from './relation-groups';

export type WikiSegment =
  | { type: 'text'; text: string }
  | { type: 'link'; text: string; kind: string; id: string; item: string | null; target: string }
  | { type: 'foreign'; text: string; alias: string; target: string }
  | { type: 'broken'; text: string; target: string };

const WIKILINK_OPEN = '[[';

const linkText = (index: ProjectIndex, address: string, item: string | null) => {
  const title = addressTitle(index.bundle, index, baseAddress(address));
  return item ? `${title} #${item}` : title;
};

export const linkSegment = (index: ProjectIndex | null, target: string, label: string | null): WikiSegment => {
  const resolved = index ? resolveIndexLink(index, target) : null;
  if (!index || !resolved || resolved.status === 'broken') return { type: 'broken', text: label || target, target };
  if (resolved.status === 'foreign') return { type: 'foreign', text: label || target, alias: resolved.alias, target };
  const { kind, id } = parseAddress(resolved.address);
  const text = label || linkText(index, resolved.address, resolved.item);
  return kind ? { type: 'link', text, kind, id, item: resolved.item, target: resolved.address } : { type: 'broken', text, target };
};

export const hasWikilinks = (text: string) => text.includes(WIKILINK_OPEN);

export const wikiSegments = (index: ProjectIndex | null, text: string): WikiSegment[] => {
  if (!hasWikilinks(text)) return [{ type: 'text', text }];
  const segments: WikiSegment[] = [];
  let cursor = 0;
  for (const link of parseWikilinks(text)) {
    if (link.start > cursor) segments.push({ type: 'text', text: text.slice(cursor, link.start) });
    segments.push(linkSegment(index, link.target, link.label));
    cursor = link.end;
  }
  if (cursor < text.length) segments.push({ type: 'text', text: text.slice(cursor) });
  return segments;
};
