import { countLabel, isRecord, readPath } from '@core/data';
import { serializeEntityFile, stringifyYaml } from '@core/format';
import type { Bundle, SectionDef } from '@core/model';

import type { IndexNode } from '../index.types';
import { itemValue } from '../item-value';
import { foldText } from './fold-text';
import { isVirtualNode } from '../virtual-nodes';

const BRIEF_VALUE_CHARS = 120;
const ELLIPSIS = '…';

export type ShowOptions = { brief?: boolean; sections?: string[]; item?: string | null };

export type ShowResult = { text: string } | { error: string };

const short = (text: string) => (text.length > BRIEF_VALUE_CHARS ? `${text.slice(0, BRIEF_VALUE_CHARS)}${ELLIPSIS}` : text);

const describeValue = (value: unknown): string => {
  if (Array.isArray(value)) return `list (${value.length})`;
  if (isRecord(value)) return `object (${countLabel(Object.keys(value).length, 'key')})`;
  if (value == null) return '';
  return short(String(value).replace(/\s+/g, ' '));
};

const sectionSize = (value: unknown) => (Array.isArray(value) ? countLabel(value.length, 'item') : countLabel(typeof value === 'string' ? value.length : 0, 'char'));

const briefText = (bundle: Bundle, node: IndexNode) => {
  const sections = bundle.kinds[node.kind]?.sections ?? [];
  const sectionRoots = new Set(sections.map((section) => section.field.split('.')[0]));
  const fields = Object.entries(node.data)
    .filter(([key]) => !sectionRoots.has(key))
    .map(([key, value]) => `${key}: ${describeValue(value)}`);
  const present = sections.filter((section) => readPath(node.data, section.field) != null);
  const sectionLines = present.map((section) => `## ${section.heading} (${section.field}): ${sectionSize(readPath(node.data, section.field))}`);
  const notes = node.notes?.trim() ? [`(notes): ${countLabel(node.notes.trim().length, 'char')}`] : [];
  return [...fields, ...sectionLines, ...notes].join('\n');
};

const renderSection = (section: SectionDef, value: unknown) => {
  const body = Array.isArray(value) ? value.map((item) => `- ${String(item)}`).join('\n') : String(value ?? '');
  return `## ${section.heading}\n\n${body}`;
};

const sectionsText = (bundle: Bundle, node: IndexNode, wanted: string[]): ShowResult => {
  const sections = bundle.kinds[node.kind]?.sections ?? [];
  const folded = wanted.map(foldText);
  const chosen = sections.filter((section) => folded.includes(foldText(section.field)) || folded.includes(foldText(section.heading)));
  if (!chosen.length) {
    const known = sections.map((section) => `${section.field} (${section.heading})`).join(', ');
    return { error: `No such sections. Sections of kind ${node.kind}: ${known || 'none'}.` };
  }
  return { text: chosen.map((section) => renderSection(section, readPath(node.data, section.field))).join('\n\n') };
};

const itemText = (bundle: Bundle, node: IndexNode, item: string): ShowResult => {
  const value = itemValue(bundle, node, item);
  if (value == null) return { error: `${node.address} has no item “${item}”.` };
  return { text: typeof value === 'string' ? value : stringifyYaml(value).trimEnd() };
};

export const showEntity = (bundle: Bundle, node: IndexNode, { brief, sections, item }: ShowOptions = {}): ShowResult => {
  if (item) return itemText(bundle, node, item);
  if (sections?.length) return sectionsText(bundle, node, sections);
  if (brief) return { text: briefText(bundle, node) };
  const kind = bundle.kinds[node.kind];
  if (isVirtualNode(node)) return { text: `${node.address} in ${node.file}
${stringifyYaml(node.data).trimEnd()}` };
  if (node.owner || !kind) return { text: `embedded in ${node.owner ?? '?'} (${node.ownerPath ?? ''}), file ${node.file}\n${stringifyYaml(node.data).trimEnd()}` };
  return { text: serializeEntityFile(node.data, kind, node.notes).trimEnd() };
};
