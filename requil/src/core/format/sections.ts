import type { KindDef, SectionDef } from '@core/model';
import { isRecord } from '@core/data';
import { blockContent, type BodyBlock } from './body-blocks';

export type SectionGroup = { root: string; nested: boolean; sections: SectionDef[] };

const LIST_ITEM_PREFIX = '- ';

export const sectionRoot = (section: SectionDef) => section.field.split('.')[0] ?? section.field;

export const sectionLeaf = (section: SectionDef) => section.field.split('.').slice(1).join('.');

export const groupSections = (kind: KindDef): SectionGroup[] => {
  const groups = new Map<string, SectionGroup>();
  for (const section of kind.sections ?? []) {
    const root = sectionRoot(section);
    const group = groups.get(root) ?? { root, nested: section.field.includes('.'), sections: [] };
    group.sections.push(section);
    groups.set(root, group);
  }
  return [...groups.values()];
};

const isSingleLine = (value: string) => !/[\r\n]/.test(value) && value === value.trim();

export const canWriteText = (value: unknown): value is string =>
  typeof value === 'string' && isSingleLine(value) && !value.startsWith('#');

export const canWriteList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string' && item !== '' && isSingleLine(item));

export const canWriteSection = (section: SectionDef, value: unknown) =>
  section.type === 'list' ? canWriteList(value) : canWriteText(value);

export const canMoveGroup = (group: SectionGroup, value: unknown) => {
  if (!group.nested) {
    const section = group.sections[0];
    return section != null && canWriteSection(section, value);
  }
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  if (!keys.length) return false;
  return keys.every((key) => {
    const section = group.sections.find((candidate) => sectionLeaf(candidate) === key);
    return section != null && canWriteSection(section, value[key]);
  });
};

export const groupSectionsInDataOrder = (group: SectionGroup, value: unknown): [SectionDef, unknown][] => {
  if (!group.nested) return group.sections.slice(0, 1).map((section) => [section, value]);
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([key, item]) => {
    const section = group.sections.find((candidate) => sectionLeaf(candidate) === key);
    return section ? [[section, item] as [SectionDef, unknown]] : [];
  });
};

export const renderSection = (section: SectionDef, value: unknown) => {
  const heading = `## ${section.heading}`;
  if (section.type === 'list') {
    const items = Array.isArray(value) ? value.map((item) => `${LIST_ITEM_PREFIX}${String(item)}`) : [];
    return items.length ? `${heading}\n\n${items.join('\n')}` : heading;
  }
  const text = typeof value === 'string' ? value : '';
  return text ? `${heading}\n\n${text}` : heading;
};

export type SectionRead = { value: string | string[]; problems: string[] };

export const readSection = (section: SectionDef, block: BodyBlock): SectionRead => {
  const lines = blockContent(block);
  if (section.type === 'text') return { value: lines.map((line) => line.trim()).join(' '), problems: [] };
  const problems: string[] = [];
  const value = lines.map((line) => {
    if (line.startsWith(LIST_ITEM_PREFIX)) return line.slice(LIST_ITEM_PREFIX.length);
    problems.push(line.trim());
    return line.trim();
  });
  return { value, problems };
};
