import type { ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';

import { INDEX_TABLE_COLUMNS, INDEX_TABLE_FILES } from './build-index-tables';
import { hierarchyLine, indexExamples, kindLines, switchesLine, usesLine, viewsLine } from './index-doc-parts';
import { code } from './markdown-table';

export const FINGERPRINT_PREFIX = 'Źródło: sha256:';
export const TOOL_PLACEHOLDER = '<narzędzie>';

export type IndexDocInput = { bundle: Bundle; index: ProjectIndex; fingerprint: string; fileTokens: Record<string, number>; toolPath?: string | null };

const REGEXP_DOT_PATTERN = /\./g;

const pattern = (address: string) => address.replace(REGEXP_DOT_PATTERN, '\\.');

const grep = (expression: string, file: string, extended = false) => code(`grep${extended ? ' -E' : ''} $'${expression}' ${file}`);

const recipes = (index: ProjectIndex) => {
  const example = indexExamples(index);
  const { entities, edges, tree, impact } = INDEX_TABLE_FILES;
  const lines = [
    `- Co to za byt: ${code(`bp card . ${example.entity}`)} albo ${grep(`^${pattern(example.entity)}\\t`, entities)}`,
    `- Szukanie: ${code('bp find . słowo [--kind rodzaj]')}; byty rodzaju: ${code('bp list . <rodzaj>')}`,
    `- Kto wskazuje: ${code(`bp refs . ${example.target} --in`)} albo ${grep(`\\t${pattern(example.target)}(#[^\\t]*)?\\t`, edges, true)}`,
    `- Na co wskazuje: ${code(`bp refs . ${example.source} --out`)} albo ${grep(`^${pattern(example.source)}\\t`, edges)}`,
  ];
  if (example.node) lines.push(`- Drzewo: ${code(`bp path . ${example.node}`)}, ${code(`bp subtree . ${example.node} --depth 2`)} albo ${grep(`^${pattern(example.node)}\\t`, tree)}`);
  if (example.switchId) {
    const switchPattern = pattern(example.switchId);
    lines.push(`- Przełącznik: ${code(`bp impact . ${example.switchId}`)} albo ${grep(`^${switchPattern}\\t`, impact)}; byty zależne: ${grep(`[+-]${switchPattern}\\\\^?([ |]|$)`, entities, true)}`);
  }
  lines.push(`- Treść: ${code(`bp show . ${example.entity} --brief`)} albo plik ${code('entities/<rodzaj>/<id>.md')}`);
  return lines;
};

const IMPACT_AREA_EXAMPLES = 2;

const impactNote = (index: ProjectIndex) => {
  const areas = [...new Set(index.impact.map((row) => row.group))].slice(0, IMPACT_AREA_EXAMPLES);
  const examples = areas.length ? `, np. ${areas.join(', ')}` : '';
  return `${INDEX_TABLE_COLUMNS.impact.join(', ')} (obszar = grupa linii wpływu${examples}; nie grupa przełączników)`;
};

const fileNotes = (index: ProjectIndex): Record<string, string> => ({
  [INDEX_TABLE_FILES.entities]: INDEX_TABLE_COLUMNS.entities.join(', '),
  [INDEX_TABLE_FILES.edges]: INDEX_TABLE_COLUMNS.edges.join(', '),
  [INDEX_TABLE_FILES.tree]: INDEX_TABLE_COLUMNS.tree.join(', '),
  [INDEX_TABLE_FILES.impact]: impactNote(index),
  'FORMAT.md': 'format, przed pierwszą edycją',
  'index/format/<rodzaj>.md': 'pola i przykład rodzaju',
});

const fileLines = (index: ProjectIndex, fileTokens: Record<string, number>) =>
  Object.entries(fileNotes(index))
    .filter(([file]) => fileTokens[file] != null)
    .map(([file, note]) => `- ${code(file)} (${fileTokens[file] ?? 0} tok.): ${note}`);

const conditionLine = (index: ProjectIndex) =>
  index.switchKind
    ? `Warunek (${code('entities.tsv')}, ${code('edges.tsv')}): ${code('+adres')} tylko z przełącznikiem, ${code('-adres')} bez niego, ${code('^')} po przodku; spacja = i, ${code('|')} = lub.`
    : '';

export const buildIndexDoc = ({ bundle, index, fingerprint, fileTokens, toolPath }: IndexDocInput) => {
  const { project } = bundle;
  const relations = [...new Set(index.edges.map((edge) => edge.rel))].sort();
  const tool = toolPath || TOOL_PLACEHOLDER;
  const parts = [
    `# ${project.name} (${code(project.id)})`,
    project.description ?? '',
    `${FINGERPRINT_PREFIX}${fingerprint}. Bytów: ${index.entities.length}, krawędzi: ${index.edges.length}. Plik generowany, nie edytuj.`,
    `## Rodzaje\n\n${kindLines(bundle).join('\n')}`,
    [hierarchyLine(bundle), switchesLine(bundle, index.switchKind), viewsLine(bundle), usesLine(bundle)].filter(Boolean).join('\n'),
    `## Indeks (TSV; grep, nie czytaj w całości)\n\n${fileLines(index, fileTokens).join('\n')}`,
    [
      `Relacje: ${relations.length ? relations.join(', ') : 'brak'}. Adres ${code('rodzaj/id')}, element ${code('rodzaj/id#lista.klucz')}.`,
      conditionLine(index),
    ].filter(Boolean).join('\n'),
    `## Przepisy (${code('bp')} = ${code(`node ${tool}/bin/blueprint.mjs`)}, ${code('.')} = ten katalog, grep w bash)\n\n${recipes(index).join('\n')}`,
    `Po edycji ${code('bp check .')} (odświeża indeks); ${code('bp index . --verify')} = kod 1, gdy indeks nieaktualny. Bez CLI potwierdzaj w pliku bytu.`,
  ];
  return `${parts.filter(Boolean).join('\n\n')}\n`;
};
