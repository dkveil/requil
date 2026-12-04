import { summaryTemplateOf } from '@core/index';
import type { Bundle, KindDef } from '@core/model';

import { type FieldRow, fieldRows } from './describe-field';
import { code } from './markdown-table';
import { pickExample } from './pick-example';

const EXAMPLE_FENCE = '````';

export const kindFormatFile = (kindId: string) => `index/format/${kindId}.md`;

const idLine = (kind: KindDef) => {
  if (kind.idField !== false) return `Id: the file name, repeated in the ${code(kind.idField)} field.`;
  return `Id: the file name only (the data has no id field)${kind.idFrom ? `; on import from the template ${code(kind.idFrom)}` : ''}.`;
};

const summaryLine = (kind: KindDef) => {
  const template = summaryTemplateOf(kind);
  if (!template) return 'Summary in the index: no summary template.';
  const variants = Array.isArray(template) ? template : [template];
  return `Summary in the index (summary): ${variants.map(code).join(' or ')}.`;
};

const fieldLine = (row: FieldRow) => {
  const traits = [row.type, row.required ? 'required' : '', row.listKey ? `item key: ${row.listKey}` : ''].filter(Boolean).join('; ');
  return `- ${code(row.path)}: ${traits}${row.description ? `. ${row.description}` : ''}`;
};

const sectionsPart = (kind: KindDef) => {
  if (!kind.sections?.length) return '';
  const lines = kind.sections.map((section) => `- ${code(`## ${section.heading}`)} -> ${code(section.field)} (${section.type === 'list' ? '“- ” items' : 'paragraph'})`);
  return `## Content sections\n\n${lines.join('\n')}`;
};

const bodyPart = (kind: KindDef) =>
  kind.body ? `## Body

The whole Markdown body after the frontmatter is the field ${code(kind.body)} (headings, lists and tables stay inside it; there are no sections and no free notes).` : '';

const examplePart = (bundle: Bundle, kind: KindDef) => {
  const example = pickExample(kind, bundle.entities[kind.id] ?? []);
  if (!example) return '';
  const note = example.trimmed ? ' Long lists and texts are trimmed (…), the file has more.' : '';
  return `## Example (${code(example.entity.file)})${note ? `\n\n${note.trim()}` : ''}\n\n${EXAMPLE_FENCE}markdown\n${example.text}${EXAMPLE_FENCE}`;
};

export const buildKindFormat = (bundle: Bundle, kind: KindDef) => {
  const count = bundle.entities[kind.id]?.length ?? 0;
  const rows = fieldRows(kind.fields);
  const parts = [
    `# ${kind.name} (${code(kind.id)}, ${count})`,
    kind.description ?? '',
    [`File: ${code(`entities/${kind.id}/<id>.md`)}. ${idLine(kind)}`, summaryLine(kind), kind.open ? 'Open kind: extra keys are allowed.' : ''].filter(Boolean).join('\n'),
    rows.length ? `## Fields\n\n${rows.map(fieldLine).join('\n')}` : '',
    sectionsPart(kind),
    bodyPart(kind),
    examplePart(bundle, kind),
  ];
  return `${parts.filter(Boolean).join('\n\n')}\n`;
};
