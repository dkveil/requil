import { readPath } from '@core/data';
import type { Bundle } from '@core/model';

import type { IndexNode } from './index.types';
import { walkObject } from './walk-data';

export type ProseText = { path: string; text: string };

export const NOTES_PATH = '(notatki)';

const WIKILINK_PATTERN = /\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g;
const CODE_PATTERN = /```[\s\S]*?(?:```|$)|`[^`\n]*`/g;
const WHITESPACE_PATTERN = /\s/;

export type Wikilink = { target: string; label: string | null; start: number; end: number };

type Range = { start: number; end: number };

const codeRanges = (text: string): Range[] => [...text.matchAll(CODE_PATTERN)].map((match) => ({ start: match.index, end: match.index + match[0].length }));

const insideCode = (ranges: Range[], start: number) => ranges.some((range) => start >= range.start && start < range.end);

export const parseWikilinks = (text: string): Wikilink[] => {
  const ranges = codeRanges(text);
  return [...text.matchAll(WIKILINK_PATTERN)]
    .filter((match) => !insideCode(ranges, match.index))
    .map((match) => ({
      target: (match[1] ?? '').trim(),
      label: match[2] != null ? match[2].trim() : null,
      start: match.index,
      end: match.index + match[0].length,
    }));
};

export const stripWikilinks = (text: string) => text.replace(WIKILINK_PATTERN, ' ');

const sectionTexts = (bundle: Bundle, node: IndexNode): ProseText[] =>
  (bundle.kinds[node.kind]?.sections ?? []).flatMap((section) => {
    const value = readPath(node.data, section.field);
    const texts = Array.isArray(value) ? value : [value];
    return texts.filter((text): text is string => typeof text === 'string' && !!text).map((text) => ({ path: section.field, text }));
  });

const isProseString = (text: string, isListValue: boolean) => !isListValue || WHITESPACE_PATTERN.test(text.trim());

const fieldTexts = (bundle: Bundle, node: IndexNode, withStrings: boolean, skipped: Set<string>): ProseText[] => {
  const fields = bundle.kinds[node.kind]?.fields;
  if (!fields) return [];
  const found: ProseText[] = [];
  walkObject(bundle, {
    field: ({ value, def, path, siblings }) => {
      if (typeof value !== 'string' || !value || skipped.has(path)) return;
      if (def.type === 'text' || (withStrings && def.type === 'string' && isProseString(value, !siblings))) found.push({ path, text: value });
    },
  }, node.data, fields);
  return found;
};

export const proseTexts = (bundle: Bundle, node: IndexNode, withStrings = false): ProseText[] => {
  const sections = sectionTexts(bundle, node);
  const skipped = new Set(sections.map((item) => item.path));
  const notes = node.notes?.trim() ? [{ path: NOTES_PATH, text: node.notes }] : [];
  return [...notes, ...sections, ...fieldTexts(bundle, node, withStrings, skipped)];
};
