import type { KindDef } from '@core/model';
import { parseEntityFile, patchEntityFile } from '@core/format';

const SAMPLE_KIND: KindDef = {
  id: 'sample',
  name: 'Próbka',
  idField: 'id',
  fields: {
    name: { type: 'string' },
    owner: { type: 'string' },
    question: { type: 'text' },
    context: { type: 'list', of: { type: 'string' } },
    answer: { type: 'text' },
  },
  sections: [
    { field: 'question', heading: 'Pytanie', type: 'text' },
    { field: 'context', heading: 'Kontekst', type: 'list' },
    { field: 'answer', heading: 'Odpowiedź', type: 'text' },
  ],
};

const SAMPLE_FILE = [
  '---',
  '# komentarz nad danymi',
  'id: sample',
  'name: Stara nazwa # komentarz w linii',
  'question:',
  'owner: zespół',
  'context:',
  'answer:',
  '---',
  '',
  'Wolna notatka przed sekcjami.',
  '',
  '## Pytanie',
  '',
  'Czy patch zachowuje plik?',
  '',
  '## Notatki własne',
  '',
  '- punkt spoza definicji',
  '',
  '## Kontekst',
  '',
  '- pierwszy',
  '',
].join('\n');

const FRONT_SECTION_FILE = [
  '---',
  'id: sample',
  'name: Nazwa',
  'question: |-',
  '  Pierwsza linia',
  '  druga linia',
  'owner: zespół',
  '---',
  '',
  '## Kontekst',
  '',
  '- punkt',
  '',
].join('\n');

const checkUnsetFrontSection = (): string[] => {
  const patched = patchEntityFile(FRONT_SECTION_FILE, SAMPLE_KIND, { unset: ['question', 'context'] });
  const parsed = parseEntityFile(patched, SAMPLE_KIND);
  const problems: string[] = [];
  if ('question' in parsed.data) problems.push('unset pola z sekcją nie usunął wartości z frontmattera');
  if ('context' in parsed.data) problems.push('unset pola z sekcją nie usunął sekcji');
  if (Object.keys(parsed.data).join(',') !== 'id,name,owner') problems.push(`unset: klucze ${Object.keys(parsed.data).join(',')}`);
  return problems;
};

export const checkPatchSample = () => {
  const problems: string[] = [];
  const patched = patchEntityFile(SAMPLE_FILE, SAMPLE_KIND, {
    set: { name: 'Nowa nazwa', context: ['pierwszy', 'drugi'] },
    sections: { answer: 'Tak.' },
  });
  const expectIncludes = (fragment: string, label: string) => {
    if (!patched.includes(fragment)) problems.push(`brak: ${label}`);
  };
  expectIncludes('# komentarz nad danymi', 'komentarz nad danymi');
  expectIncludes('name: Nowa nazwa # komentarz w linii', 'komentarz w linii przy zmienionym kluczu');
  expectIncludes('Wolna notatka przed sekcjami.', 'wolna notatka');
  expectIncludes('## Notatki własne\n\n- punkt spoza definicji', 'sekcja spoza definicji');
  expectIncludes('## Kontekst\n\n- pierwszy\n- drugi', 'zmieniona lista w sekcji');
  expectIncludes('## Odpowiedź\n\nTak.', 'nowa sekcja');
  const parsed = parseEntityFile(patched, SAMPLE_KIND);
  const order = Object.keys(parsed.data).join(',');
  if (order !== 'id,name,question,owner,context,answer') problems.push(`kolejność kluczy: ${order}`);
  if (parsed.data.question !== 'Czy patch zachowuje plik?') problems.push('sekcja Pytanie zmieniona');
  if (!parsed.notes?.includes('Wolna notatka') || !parsed.notes.includes('Notatki własne')) problems.push('notatki nie wróciły z parse');
  problems.push(...checkUnsetFrontSection());
  return { problems, patched };
};
