import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export type SampleFiles = Record<string, string>;

export type Check = { label: string; ok: boolean; detail?: string };

export const PROJECT_ID = 'concept-sample';
export const CORE_COMMENT = '# core scope, reviewed by the team';
export const STATUS_COMMENT = '# waiting for review';
export const KEPT_ITEM_COMMENT = '# both themes stay together';
export const LOANS_MARKER = 'Loans marker: a reader borrows a book for three weeks.';
export const REMINDERS_MARKER = 'Reminders marker: a message goes out two days before the due date.';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

const feature = (id: string, fields: string[], body = '') => lines('---', `id: ${id}`, ...fields, '---', ...(body ? ['', body] : []));

export const SAMPLE_FILES: SampleFiles = {
  'project.yaml': lines(`id: ${PROJECT_ID}`, 'name: Concept sample'),
  'switches.yaml': lines(
    'kind: feature',
    'choices: { kind: choice }',
    'overlays:',
    '  - id: new-columns',
    '    op: extend',
    '    source: columns',
    '    kind: table',
    '    list: columns',
    '    impact: { group: database, text: "New column {$entity}.{$item}" }',
    'cost:',
    '  counters:',
    '    - { overlay: new-columns, sign: "+", forms: [column, columns, columns] }',
    'impact:',
    '  groups:',
    '    - { id: database, title: Database changes }',
  ),
  'kinds/feature.yaml': lines(
    'id: feature',
    'name: Feature',
    'fields:',
    '  name: { type: string }',
    '  choice: { type: ref, kind: choice }',
    '  default: { type: boolean }',
    '  requires: { type: list, of: { type: ref, kind: feature } }',
    '  columns: { type: map, of: { type: list, of: { type: string } }, keys: { kind: table } }',
  ),
  'kinds/choice.yaml': lines('id: choice', 'name: Choice', 'fields:', '  name: { type: string }'),
  'kinds/table.yaml': lines('id: table', 'name: Table', 'fields:', '  name: { type: string }', '  columns: { type: list, of: { type: string } }'),
  'entities/choice/theme.md': lines('---', 'id: theme', 'name: Theme', '---'),
  'entities/table/book.md': lines('---', 'id: book', 'name: Book', 'columns: [title, author]', '---'),
  'entities/feature/_order.yaml': lines('[search, loans, reminders, export, theme-light, theme-dark]'),
  'entities/feature/search.md': feature('search', ['name: Search', 'default: true']),
  'entities/feature/loans.md': feature('loans', ['name: Loans', 'default: true', 'requires: [search]', 'columns:', '  book: [due_date]'], LOANS_MARKER),
  'entities/feature/reminders.md': feature('reminders', ['name: Reminders', 'requires: [loans]'], REMINDERS_MARKER),
  'entities/feature/export.md': feature('export', ['name: Export']),
  'entities/feature/theme-light.md': feature('theme-light', ['name: Light theme', 'choice: theme', 'default: true']),
  'entities/feature/theme-dark.md': feature('theme-dark', ['name: Dark theme', 'choice: theme']),
  'concepts/core.yaml': lines(
    CORE_COMMENT,
    'id: core',
    'name: Core',
    `status: accepted ${STATUS_COMMENT}`,
    'order: 2',
    'features:',
    '  - search',
    '  - export',
    `  ${KEPT_ITEM_COMMENT}`,
    '  - theme-light',
    '  - theme-dark',
  ),
  'concepts/lending.yaml': lines('id: lending', 'name: Lending', 'status: draft', 'summary: Borrowing books and reminding readers.', 'order: 1', 'features:', '  - loans', '  - reminders'),
};

export const writeSample = (files: SampleFiles = SAMPLE_FILES): string => {
  const dir = mkdtempSync(join(tmpdir(), 'blueprint-concepts-'));
  for (const [file, text] of Object.entries(files)) {
    const target = join(dir, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, 'utf8');
  }
  return dir;
};

export const withSample = async <T>(run: (dir: string) => T | Promise<T>, files: SampleFiles = SAMPLE_FILES): Promise<T> => {
  const dir = writeSample(files);
  try {
    return await run(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
