import { rmSync } from 'node:fs';

import { entityScope, render } from '@core/template';
import { loadProject } from '@server/project-fs';

import { writeSampleProject } from './sample-project';

type Check = { label: string; ok: boolean; detail?: string };

const LABEL_FILES = {
  'project.yaml': 'id: labels\nname: Etykiety\n',
  'kinds/author.yaml': ['id: author', 'name: Autor', 'summary: "{name}, {country}"', 'fields:', '  name: { type: string }', '  country: { type: string }', ''].join('\n'),
  'kinds/press.yaml': ['id: press', 'name: Wydawnictwo', 'fields:', '  name: { type: string }', ''].join('\n'),
  'kinds/book.yaml': [
    'id: book',
    'name: Książka',
    'fields:',
    '  genre: { type: enum, values: [{ value: novel, label: Powieść }, { value: essay }] }',
    '  tags: { type: list, of: { type: enum, values: [{ value: short, label: Krótka }, { value: long, label: Długa }] } }',
    '  author: { type: ref, kind: author }',
    '  press: { type: ref, kind: press }',
    '  other: { type: enum, values: [{ value: essay }] }',
    '',
  ].join('\n'),
  'entities/author/ola.md': '---\nid: ola\nname: Ola\ncountry: Polska\n---\n',
  'entities/press/znak.md': '---\nid: znak\nname: Znak\n---\n',
  'entities/book/b1.md': '---\nid: b1\ngenre: novel\ntags: [short, long]\nauthor: ola\npress: znak\nother: essay\n---\n',
};

const CASES: [string, string][] = [
  ['{genre}', 'novel'],
  ['{genre|label}', 'Powieść'],
  ['{other|label}', 'essay'],
  ['{tags|label}', 'Krótka, Długa'],
  ['{tags|label|count}', '2'],
  ['{author}', 'ola'],
  ['{author|label}', 'Ola, Polska'],
  ['{press|label}', 'znak'],
  ['{author.name}', 'Ola'],
];

export const checkTemplateLabels = (): Check[] => {
  const dir = writeSampleProject(LABEL_FILES);
  try {
    const bundle = loadProject(dir);
    const book = bundle.entities.book?.[0];
    if (!book) return [{ label: 'filtr |label: brak bytu próbki', ok: false }];
    const scope = entityScope(bundle, book);
    const wrong = CASES.map(([template, expected]) => ({ template, expected, actual: render(template, { bundle, scope }) })).filter(
      (entry) => entry.actual !== entry.expected,
    );
    return [{ label: `filtr |label: ${CASES.length - wrong.length}/${CASES.length} szablonów`, ok: !wrong.length, detail: JSON.stringify(wrong) }];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
