import { parseDocument } from 'yaml';
import type { EntityData, Finding, KindDef, SectionDef } from '@core/model';
import { isRecord } from '@core/data';
import { blockText, splitBody, type BodyBlock } from './body-blocks';
import { readBodyValue } from './body-field';
import { splitFrontMatter } from './front-matter';
import { yamlErrorMessage } from './yaml-error-message';
import { groupSections, readSection, sectionLeaf, sectionRoot } from './sections';

export type ParsedEntityFile = { data: EntityData; notes?: string; findings: Finding[] };

const finding = (level: Finding['level'], code: string, message: string): Finding => ({ level, code, message });

const readFrontMatter = (frontMatter: string | null, findings: Finding[]): EntityData => {
  if (frontMatter == null) {
    findings.push(finding('error', 'front-matter-missing', 'Missing YAML frontmatter (the file must start with ---).'));
    return {};
  }
  const document = parseDocument(frontMatter);
  const yamlError = yamlErrorMessage(document.errors);
  if (yamlError) {
    findings.push(finding('error', 'yaml-syntax', yamlError));
    return {};
  }
  const value: unknown = document.toJS();
  if (value == null) return {};
  if (isRecord(value)) return value;
  findings.push(finding('error', 'front-matter-shape', 'Frontmatter must be a key: value map.'));
  return {};
};

const applySection = (data: EntityData, section: SectionDef, value: unknown) => {
  const root = sectionRoot(section);
  const leaf = sectionLeaf(section);
  if (!leaf) {
    data[root] = value;
    return;
  }
  const current = data[root];
  const target = isRecord(current) ? current : {};
  target[leaf] = value;
  data[root] = target;
};

const removeEmptyPlaceholders = (data: EntityData, kind: KindDef) => {
  for (const group of groupSections(kind)) if (group.root in data && data[group.root] == null) delete data[group.root];
};

const parseBodyKind = (data: EntityData, body: string, field: string, findings: Finding[]): ParsedEntityFile => {
  const value = readBodyValue(body);
  if (!value) return { data, findings };
  if (data[field] != null) findings.push(finding('warning', 'body-duplicate', `Field “${field}” is both in the frontmatter and in the body; the body counts.`));
  const front = Object.fromEntries(Object.entries(data).filter(([key]) => key !== field));
  return { data: { ...front, [field]: value }, findings };
};

export const parseEntityFile = (text: string, kind: KindDef): ParsedEntityFile => {
  const findings: Finding[] = [];
  const { frontMatter, body } = splitFrontMatter(text);
  const data = readFrontMatter(frontMatter, findings);
  if (kind.body) return parseBodyKind(data, body, kind.body, findings);
  const headings = new Map((kind.sections ?? []).map((section) => [section.heading, section]));
  const seen = new Set<string>();
  const freeBlocks: BodyBlock[] = [];
  for (const block of splitBody(body)) {
    const section = block.heading == null ? null : headings.get(block.heading);
    if (!section) {
      freeBlocks.push(block);
      continue;
    }
    if (seen.has(section.heading)) findings.push(finding('warning', 'section-duplicate', `Section “${section.heading}” appears more than once, the last one counts.`));
    seen.add(section.heading);
    const { value, problems } = readSection(section, block);
    for (const line of problems) findings.push(finding('warning', 'section-line', `Section “${section.heading}”: line without “- ” treated as an item: ${line}`));
    applySection(data, section, value);
  }
  removeEmptyPlaceholders(data, kind);
  const notes = freeBlocks.map(blockText).filter(Boolean).join('\n\n');
  return notes ? { data, notes, findings } : { data, findings };
};
