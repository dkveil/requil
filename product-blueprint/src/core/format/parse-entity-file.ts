import { parseDocument } from 'yaml';
import type { EntityData, Finding, KindDef, SectionDef } from '@core/model';
import { isRecord } from '@core/data';
import { blockText, splitBody, type BodyBlock } from './body-blocks';
import { splitFrontMatter } from './front-matter';
import { yamlErrorMessage } from './yaml-error-message';
import { groupSections, readSection, sectionLeaf, sectionRoot } from './sections';

export type ParsedEntityFile = { data: EntityData; notes?: string; findings: Finding[] };

const finding = (level: Finding['level'], code: string, message: string): Finding => ({ level, code, message });

const readFrontMatter = (frontMatter: string | null, findings: Finding[]): EntityData => {
  if (frontMatter == null) {
    findings.push(finding('error', 'front-matter-missing', 'Brak frontmattera YAML (plik musi zaczynać się od ---).'));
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
  findings.push(finding('error', 'front-matter-shape', 'Frontmatter musi być mapą klucz: wartość.'));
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

export const parseEntityFile = (text: string, kind: KindDef): ParsedEntityFile => {
  const findings: Finding[] = [];
  const { frontMatter, body } = splitFrontMatter(text);
  const data = readFrontMatter(frontMatter, findings);
  const headings = new Map((kind.sections ?? []).map((section) => [section.heading, section]));
  const seen = new Set<string>();
  const freeBlocks: BodyBlock[] = [];
  for (const block of splitBody(body)) {
    const section = block.heading == null ? null : headings.get(block.heading);
    if (!section) {
      freeBlocks.push(block);
      continue;
    }
    if (seen.has(section.heading)) findings.push(finding('warning', 'section-duplicate', `Sekcja „${section.heading}” występuje więcej niż raz, liczy się ostatnia.`));
    seen.add(section.heading);
    const { value, problems } = readSection(section, block);
    for (const line of problems) findings.push(finding('warning', 'section-line', `Sekcja „${section.heading}”: linia bez „- ” potraktowana jako punkt: ${line}`));
    applySection(data, section, value);
  }
  removeEmptyPlaceholders(data, kind);
  const notes = freeBlocks.map(blockText).filter(Boolean).join('\n\n');
  return notes ? { data, notes, findings } : { data, findings };
};
