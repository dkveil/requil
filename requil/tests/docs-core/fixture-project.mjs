import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const FIXTURE_PROJECT_ID = 'docs-core';
export const LIST_VIEW_ID = 'catalog';

const FEATURES = [
  { id: 'loans', name: 'Loans', group: 'Lending' },
  { id: 'reminders', name: 'Reminders', group: 'Lending' },
  { id: 'fines', name: 'Fines', group: 'Lending' },
  { id: 'search', name: 'Search', group: 'Catalog' },
];

const FEATURE_KIND = [
  'id: feature',
  'name: Feature',
  'plural: Features',
  'summary: "{name}: a feature of the library app in group {group}"',
  'fields:',
  '  name: { type: string, required: true }',
  '  group: { type: string }',
  '',
].join('\n');

const DECISION_KIND = [
  'id: decision',
  'name: Decision',
  'plural: Decisions',
  'summary: ["{title}: {outcome|cut:120}", "{title}: a decision of the library app, still {status|label}"]',
  'fields:',
  '  title: { type: string, required: true }',
  '  status:',
  '    type: enum',
  '    values:',
  '      - { value: open, label: Open }',
  '      - { value: decided, label: Decided }',
  '  features: { type: list, of: { type: ref, kind: "@feature" } }',
  '  concept: { type: ref, kind: "@concept" }',
  '  stage: { type: ref, kind: "@stage" }',
  '  context: { type: text }',
  '  outcome: { type: text }',
  'sections:',
  '  - { field: context, heading: Context, type: text }',
  '  - { field: outcome, heading: Outcome, type: text }',
  '',
].join('\n');

const NOTE_KIND = [
  'id: note',
  'name: Note',
  'plural: Notes',
  'summary: "{title}: a working note about the library app"',
  'body: content',
  'fields:',
  '  title: { type: string, required: true }',
  '  tags: { type: list, of: { type: string } }',
  '  content: { type: text }',
  '',
].join('\n');

const LIST_VIEW = [
  `id: ${LIST_VIEW_ID}`,
  'name: Catalog',
  'type: list',
  'kinds: [decision, note]',
  'title: ["{title}", "{id}"]',
  'columns:',
  '  - { label: Title, template: ["{title}", "{id}"] }',
  '  - { label: Kind, source: kind }',
  '',
].join('\n');

const CONCEPT = [
  'id: lending',
  'name: Lending',
  'status: accepted',
  'summary: Borrowing books and reminding readers about the due date.',
  'features: [loans, reminders, fines]',
  'stages:',
  '  - id: first-loans',
  '    name: First loans',
  '    features: [loans, reminders]',
  '  - id: fines',
  '    name: Fines',
  '    features: [fines]',
  '',
].join('\n');

export const NOTE_BODY = [
  'Rules we agreed on for [[@concept/lending|lending]].',
  '',
  '## Due dates',
  '',
  'A loan lasts **three weeks** and *one* renewal is allowed. See [[decision/reminder-channel]] and [[@stage/lending/fines]].',
  '',
  '- First item with `inline code`',
  '- Second item about [[@feature/reminders]]',
  '',
  '- [x] Agree on the loan length',
  '- [ ] Agree on the fine amount',
  '',
  '> Readers asked for a grace day.',
  '',
  '| Item | Days |',
  '| --- | --- |',
  '| Book | 21 |',
  '| Film | 7 |',
  '',
  '```',
  'loan.days = 21',
  '```',
  '',
  'Read more on [the project site](https://example.org/library).',
  '',
  '<script>window.__docsCoreInjected = true;</script>',
  '<img src="x" onerror="window.__docsCoreInjected = true">',
].join('\n');

const decisionFile = [
  '---',
  'id: reminder-channel',
  'title: Reminder channel',
  'status: decided',
  'features: [reminders, loans]',
  'concept: lending',
  'stage: lending/first-loans',
  'context:',
  'outcome:',
  '---',
  '',
  '## Context',
  '',
  'Readers forget due dates; [[@feature/reminders|reminders]] go out before [[@stage/lending/first-loans]] ends.',
  '',
  '## Outcome',
  '',
  'Send email reminders three days before the due date, as planned in [[@concept/lending]].',
  '',
].join('\n');

const otherDecisionFile = [
  '---',
  'id: search-scope',
  'title: Search scope',
  'status: open',
  'features: [search]',
  'context:',
  '---',
  '',
  '## Context',
  '',
  'Search covers titles and authors; linked to [[note/loan-rules]].',
  '',
].join('\n');

const noteFile = ['---', 'id: loan-rules', 'title: Loan rules', 'tags:', '  - lending', '  - rules', '---', '', NOTE_BODY, ''].join('\n');

export const NOTE_FILE_TEXT = noteFile;

export const FIXTURE_FILES = {
  'project.yaml': `id: ${FIXTURE_PROJECT_ID}\nname: Library docs\ndescription: A small library app documented with decisions and notes.\nviews: [${LIST_VIEW_ID}]\n`,
  'switches.yaml': 'kind: feature\nfields:\n  name: name\n  group: group\n',
  'kinds/feature.yaml': FEATURE_KIND,
  'kinds/decision.yaml': DECISION_KIND,
  'kinds/note.yaml': NOTE_KIND,
  [`views/${LIST_VIEW_ID}.yaml`]: LIST_VIEW,
  'concepts/lending.yaml': CONCEPT,
  'entities/feature/_order.yaml': FEATURES.map((feature) => `- ${feature.id}\n`).join(''),
  ...Object.fromEntries(FEATURES.map((feature) => [`entities/feature/${feature.id}.md`, `---\nid: ${feature.id}\nname: ${feature.name}\ngroup: ${feature.group}\n---\n`])),
  'entities/decision/_order.yaml': '- reminder-channel\n- search-scope\n',
  'entities/decision/reminder-channel.md': decisionFile,
  'entities/decision/search-scope.md': otherDecisionFile,
  'entities/note/_order.yaml': '- loan-rules\n',
  'entities/note/loan-rules.md': noteFile,
};

export const writeFixtureProject = async (projectsDir) => {
  for (const [path, content] of Object.entries(FIXTURE_FILES)) {
    const target = join(projectsDir, FIXTURE_PROJECT_ID, path);
    await mkdir(join(target, '..'), { recursive: true });
    await writeFile(target, content, 'utf8');
  }
  const registry = join(projectsDir, 'registry.yaml');
  await writeFile(registry, `projects:\n  - path: ${FIXTURE_PROJECT_ID}\n`, 'utf8');
  return join(projectsDir, FIXTURE_PROJECT_ID);
};

export const registryOf = (projectsDir) => join(projectsDir, 'registry.yaml');
