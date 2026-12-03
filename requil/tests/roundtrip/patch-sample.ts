import type { KindDef } from '@core/model';
import { parseEntityFile, patchEntityFile } from '@core/format';

const SAMPLE_KIND: KindDef = {
  id: 'sample',
  name: 'Sample',
  idField: 'id',
  fields: {
    name: { type: 'string' },
    owner: { type: 'string' },
    question: { type: 'text' },
    context: { type: 'list', of: { type: 'string' } },
    answer: { type: 'text' },
  },
  sections: [
    { field: 'question', heading: 'Question', type: 'text' },
    { field: 'context', heading: 'Context', type: 'list' },
    { field: 'answer', heading: 'Answer', type: 'text' },
  ],
};

const SAMPLE_FILE = [
  '---',
  '# comment above the data',
  'id: sample',
  'name: Old name # inline comment',
  'question:',
  'owner: team',
  'context:',
  'answer:',
  '---',
  '',
  'Free note before the sections.',
  '',
  '## Question',
  '',
  'Does the patch keep the file?',
  '',
  '## Own notes',
  '',
  '- item outside the definition',
  '',
  '## Context',
  '',
  '- first',
  '',
].join('\n');

const FRONT_SECTION_FILE = [
  '---',
  'id: sample',
  'name: Name',
  'question: |-',
  '  First line',
  '  second line',
  'owner: team',
  '---',
  '',
  '## Context',
  '',
  '- item',
  '',
].join('\n');

const checkUnsetFrontSection = (): string[] => {
  const patched = patchEntityFile(FRONT_SECTION_FILE, SAMPLE_KIND, { unset: ['question', 'context'] });
  const parsed = parseEntityFile(patched, SAMPLE_KIND);
  const problems: string[] = [];
  if ('question' in parsed.data) problems.push('unset of a field with a section did not remove the value from the frontmatter');
  if ('context' in parsed.data) problems.push('unset of a field with a section did not remove the section');
  if (Object.keys(parsed.data).join(',') !== 'id,name,owner') problems.push(`unset: keys ${Object.keys(parsed.data).join(',')}`);
  return problems;
};

export const checkPatchSample = () => {
  const problems: string[] = [];
  const patched = patchEntityFile(SAMPLE_FILE, SAMPLE_KIND, {
    set: { name: 'New name', context: ['first', 'second'] },
    sections: { answer: 'Yes.' },
  });
  const expectIncludes = (fragment: string, label: string) => {
    if (!patched.includes(fragment)) problems.push(`missing: ${label}`);
  };
  expectIncludes('# comment above the data', 'comment above the data');
  expectIncludes('name: New name # inline comment', 'inline comment next to the changed key');
  expectIncludes('Free note before the sections.', 'free note');
  expectIncludes('## Own notes\n\n- item outside the definition', 'section outside the definition');
  expectIncludes('## Context\n\n- first\n- second', 'changed list in a section');
  expectIncludes('## Answer\n\nYes.', 'new section');
  const parsed = parseEntityFile(patched, SAMPLE_KIND);
  const order = Object.keys(parsed.data).join(',');
  if (order !== 'id,name,question,owner,context,answer') problems.push(`key order: ${order}`);
  if (parsed.data.question !== 'Does the patch keep the file?') problems.push('the Question section changed');
  if (!parsed.notes?.includes('Free note') || !parsed.notes.includes('Own notes')) problems.push('notes did not come back from parse');
  problems.push(...checkUnsetFrontSection());
  return { problems, patched };
};
