import { SAMPLE_FILES, type SampleFiles } from './sample-project';

export const PLAN_COMMENT = '# library plan, agreed with the team';
export const SPRINT_COMMENT = '# first sprint';

const lines = (...parts: string[]) => `${parts.join('\n')}\n`;

export const LIBRARY_HEAD = ['id: library', 'name: Library', 'status: accepted', 'features:', '  - search', '  - loans', '  - reminders', '  - export', '  - theme-light', '  - theme-dark'];

export const LIBRARY_STAGES = [
  'stages:',
  `  ${SPRINT_COMMENT}`,
  '  - id: basics',
  '    name: Basics',
  '    summary: Search and loans come first.',
  '    features: [search, loans]',
  '  - id: reminders',
  '    name: Reminders',
  '    features:',
  '      - reminders',
];

const withoutConcepts = Object.fromEntries(Object.entries(SAMPLE_FILES).filter(([file]) => !file.startsWith('concepts/')));

export const stagedFiles = (stages: string[] = LIBRARY_STAGES, extra: SampleFiles = {}): SampleFiles => ({
  ...withoutConcepts,
  'entities/feature/_order.yaml': lines('[search, loans, reminders, export, digest, theme-light, theme-dark]'),
  'entities/feature/digest.md': lines('---', 'id: digest', 'name: Digest', 'requires: [reminders]', '---'),
  'concepts/library.yaml': lines(PLAN_COMMENT, ...LIBRARY_HEAD, ...stages),
  ...extra,
});

export const STAGED_FILES = stagedFiles();
