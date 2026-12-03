import { compareText, type IndexSettings } from '@core/index';
import type { Bundle } from '@core/model';

import { kindFormatFile } from './build-kind-format';
import { code } from './markdown-table';

const sortedKinds = (bundle: Bundle) => Object.values(bundle.kinds).sort((left, right) => compareText(left.id, right.id));

const fileRules = () => [
  '## Plik bytu',
  [
    `- Jeden byt to plik ${code('entities/<rodzaj>/<id>.md')}: frontmatter YAML z danymi, potem sekcje ${code('## Nagłówek')} zadeklarowane w rodzaju. Nazwa pliku to id (litery, cyfry, ${code('-')}, ${code('_')}, ${code('.')}).`,
    '- Kolejność kluczy frontmattera jest kolejnością pól w danych i w eksporcie JSON: nie przestawiaj kluczy.',
    `- Klucz bez wartości (np. ${code('details:')}) wyznacza miejsce pola przeniesionego do sekcji. Sekcja ${code('list')} to punkty ${code('- tekst')}, sekcja ${code('text')} to akapit.`,
    '- Tekst przed pierwszą sekcją i nagłówki spoza rodzaju to wolne notatki: zapis je zachowuje, nie trafiają do danych ani eksportu.',
    `- Kolejność bytów rodzaju: ${code('entities/<rodzaj>/_order.yaml')} (nowy byt dopisz do listy).`,
  ].join('\n'),
];

const commonFields = (bundle: Bundle) => {
  const { when, unless } = bundle.conditions;
  return [
    '## Pola wspólne (na bycie i na każdym obiekcie)',
    [
      `- ${code('state')}: built, planned albo concept; ${code('state: built')} wymaga ${code('evidence')}.`,
      `- ${code('evidence')}: lista ${code('{ file | commit | endpoint, note }')}.`,
      `- ${code(when)}: id przełącznika; obiekt istnieje tylko, gdy przełącznik jest włączony.`,
      `- ${code(unless)}: id przełącznika; obiekt znika, gdy przełącznik jest włączony.`,
      `- ${code('aliases')}: lista dodatkowych nazw bytu (szukanie w ${code('find')}, wzmianki).`,
    ].join('\n'),
  ];
};

const referenceRules = (bundle: Bundle) => {
  const aliases = (bundle.project.uses ?? []).map((use) => `${code(use.as)} (${use.path})`);
  return [
    '## Odwołania i adresy',
    [
      `- Pole ${code('ref')} zawiera id bytu wskazanego rodzaju; ${code('alias:id')} wskazuje byt projektu z ${code('uses')}${aliases.length ? `: ${aliases.join(', ')}` : ''}.`,
      `- Pole ${code('children')} to lista id dzieci, a pole ${code('ref')} z ${code('parent: true')} wskazuje rodzica (hierarchia). Mapa z ${code('keys')} ma za klucze id bytów. ${code('ref')} z ${code('item')} wskazuje element listy w bycie z sąsiedniego pola ${code('ref')}; z ${code('separator')} wartość to ${code('id.element')} w jednym tekście. ${code('by')} wskazuje byt po wartości jego pola zamiast ${code('id')}, ${code('also')} to wartości dozwolone, które nie są bytem.`,
      `- Pole ${code('embed')} zawiera cały byt innego rodzaju; indeks pokazuje go pod adresem tego rodzaju.`,
      `- Adres w indeksie i CLI: ${code('rodzaj/id')}; element listy ${code('rodzaj/id#lista.klucz')}; byt projektu powiązanego ${code('alias:rodzaj/id')}.`,
      '- Klucz elementu listy to pierwsze wymagane pole tekstowe elementu, gdy wartości wyglądają jak id i są unikalne (np. nazwa kolumny). Lista bez klucza nie dodaje segmentu do ścieżki; element pokazuje wtedy numer (`#lista.0`).',
    ].join('\n'),
  ];
};

const proseRules = (settings: IndexSettings) => {
  const mentions = settings.mentions
    ? `- Wzmianki: id bytów rodzajów ${settings.mentions.kinds.map(code).join(', ')}${settings.mentions.compoundOnly ? ' (tylko id złożone)' : ''} i ich ${code('aliases')} znalezione jako całe słowa w tekstach trafiają do indeksu jako relacja ${code('mention')}.`
    : `- Wzmianki (niepodlinkowane id w tekście) są wyłączone; włącza je ${code('index.mentions')} w ${code('project.yaml')}.`;
  return [
    '## Linki w tekście',
    [
      `- Wikilink ${code('[[rodzaj/id]]')}, ${code('[[rodzaj/id#lista.klucz]]')} albo ${code('[[rodzaj/id|tekst]]')} w sekcjach, wolnych notatkach i polach typu ${code('text')}; w kodzie (odwrotne apostrofy) nie jest linkiem. ${code('check')} zgłasza link do nieistniejącego bytu albo elementu (${code('link-missing')}) i nieznany alias (${code('link-alias')}); link bez rodzaju działa, gdy id jest jednoznaczne.`,
      mentions,
    ].join('\n'),
  ];
};

const editingRules = () => [
  '## Edycja',
  [
    `- Treść: ${code('entities/')}, ${code('kinds/')}, ${code('project.yaml')}, ${code('switches.yaml')}, ${code('views/')}, ${code('exports/')}.`,
    `- Nie edytuj: ${code('INDEX.md')}, ${code('FORMAT.md')}, ${code('index/')} (generowane) ani ${code('ui/')} (stan interfejsu).`,
    `- Po edycji uruchom ${code('blueprint check <katalog>')}: waliduje odwołania i odświeża indeks.`,
  ].join('\n'),
];

const kindList = (bundle: Bundle) => [
  '## Format rodzajów',
  sortedKinds(bundle)
    .map((kind) => `- ${code(kind.id)} ${kind.name}: ${code(kindFormatFile(kind.id))}`)
    .join('\n'),
];

export const buildFormatDoc = (bundle: Bundle, settings: IndexSettings) => {
  const parts = [
    `# Format projektu: ${bundle.project.name}`,
    `Plik generowany przez ${code('blueprint index')} i ${code('blueprint check')}. Nie edytuj ręcznie. Przed edycją bytu przeczytaj też format jego rodzaju.`,
    ...fileRules(),
    ...commonFields(bundle),
    ...referenceRules(bundle),
    ...proseRules(settings),
    ...editingRules(),
    ...kindList(bundle),
  ];
  return `${parts.join('\n\n')}\n`;
};
