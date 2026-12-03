import { summaryTemplateOf } from '@core/index';
import type { Bundle, KindDef } from '@core/model';

import { type FieldRow, fieldRows } from './describe-field';
import { code } from './markdown-table';
import { pickExample } from './pick-example';

const EXAMPLE_FENCE = '````';

export const kindFormatFile = (kindId: string) => `index/format/${kindId}.md`;

const idLine = (kind: KindDef) => {
  if (kind.idField !== false) return `Id: nazwa pliku, powtórzona w polu ${code(kind.idField)}.`;
  return `Id: tylko nazwa pliku (pola id nie ma w danych)${kind.idFrom ? `; przy imporcie z szablonu ${code(kind.idFrom)}` : ''}.`;
};

const summaryLine = (kind: KindDef) => {
  const template = summaryTemplateOf(kind);
  if (!template) return 'Opis w spisie: brak szablonu summary.';
  const variants = Array.isArray(template) ? template : [template];
  return `Opis w spisie (summary): ${variants.map(code).join(' albo ')}.`;
};

const fieldLine = (row: FieldRow) => {
  const traits = [row.type, row.required ? 'wymagane' : '', row.listKey ? `klucz elementu: ${row.listKey}` : ''].filter(Boolean).join('; ');
  return `- ${code(row.path)}: ${traits}${row.description ? `. ${row.description}` : ''}`;
};

const sectionsPart = (kind: KindDef) => {
  if (!kind.sections?.length) return '';
  const lines = kind.sections.map((section) => `- ${code(`## ${section.heading}`)} -> ${code(section.field)} (${section.type === 'list' ? 'punkty „- ”' : 'akapit'})`);
  return `## Sekcje treści\n\n${lines.join('\n')}`;
};

const examplePart = (bundle: Bundle, kind: KindDef) => {
  const example = pickExample(kind, bundle.entities[kind.id] ?? []);
  if (!example) return '';
  const note = example.trimmed ? ' Długie listy i teksty przycięte (…), plik ma więcej.' : '';
  return `## Przykład (${code(example.entity.file)})${note ? `\n\n${note.trim()}` : ''}\n\n${EXAMPLE_FENCE}markdown\n${example.text}${EXAMPLE_FENCE}`;
};

export const buildKindFormat = (bundle: Bundle, kind: KindDef) => {
  const count = bundle.entities[kind.id]?.length ?? 0;
  const rows = fieldRows(kind.fields);
  const parts = [
    `# ${kind.name} (${code(kind.id)}, ${count})`,
    kind.description ?? '',
    [`Plik: ${code(`entities/${kind.id}/<id>.md`)}. ${idLine(kind)}`, summaryLine(kind), kind.open ? 'Rodzaj otwarty: dodatkowe klucze są dozwolone.' : ''].filter(Boolean).join('\n'),
    rows.length ? `## Pola\n\n${rows.map(fieldLine).join('\n')}` : '',
    sectionsPart(kind),
    examplePart(bundle, kind),
  ];
  return `${parts.filter(Boolean).join('\n\n')}\n`;
};
