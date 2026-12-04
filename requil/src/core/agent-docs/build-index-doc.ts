import type { ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';

import { INDEX_TABLE_COLUMNS, INDEX_TABLE_FILES } from './build-index-tables';
import { documentsSection } from './documents-section';
import { hierarchyLine, indexExamples, kindLines, switchesLine, targetsLine, usesLine, viewsLine } from './index-doc-parts';
import { code } from './markdown-table';

export const FINGERPRINT_PREFIX = 'Source: sha256:';
export const TOOL_PLACEHOLDER = '<tool>';

export type IndexDocInput = { bundle: Bundle; index: ProjectIndex; fingerprint: string; fileTokens: Record<string, number>; toolPath?: string | null };

const REGEXP_DOT_PATTERN = /\./g;

const pattern = (address: string) => address.replace(REGEXP_DOT_PATTERN, '\\.');

const grep = (expression: string, file: string, extended = false) => code(`grep${extended ? ' -E' : ''} $'${expression}' ${file}`);

const recipes = (index: ProjectIndex) => {
  const example = indexExamples(index);
  const { entities, edges, tree, impact } = INDEX_TABLE_FILES;
  const lines = [
    `- Start with ${code('requil find . <word>')}, ${code(`requil card . ${example.entity}`)} and ${code('requil list . <kind> --where <field>=<value>')}; recent edits: ${code('requil changes .')}`,
    `- What an entity is: ${code(`requil card . ${example.entity}`)} or ${grep(`^${pattern(example.entity)}\\t`, entities)}`,
    `- Search: ${code('requil find . word [--kind kind]')}; entities of a kind: ${code('requil list . <kind>')}`,
    `- What points to it: ${code(`requil refs . ${example.target} --in`)} or ${grep(`\\t${pattern(example.target)}(#[^\\t]*)?\\t`, edges, true)}`,
    `- What it points to: ${code(`requil refs . ${example.source} --out`)} or ${grep(`^${pattern(example.source)}\\t`, edges)}`,
  ];
  if (example.node) lines.push(`- Tree: ${code(`requil path . ${example.node}`)}, ${code(`requil subtree . ${example.node} --depth 2`)} or ${grep(`^${pattern(example.node)}\\t`, tree)}`);
  if (example.switchId) {
    const switchPattern = pattern(example.switchId);
    lines.push(`- Switch: ${code(`requil impact . ${example.switchId}`)} or ${grep(`^${switchPattern}\\t`, impact)}; dependent entities: ${grep(`[+-]${switchPattern}\\\\^?([ |]|$)`, entities, true)}`);
  }
  lines.push(`- Content: ${code(`requil show . ${example.entity} --brief`)} or the file ${code('entities/<kind>/<id>.md')}`);
  return lines;
};

const IMPACT_AREA_EXAMPLES = 2;

const impactNote = (index: ProjectIndex) => {
  const areas = [...new Set(index.impact.map((row) => row.group))].slice(0, IMPACT_AREA_EXAMPLES);
  const examples = areas.length ? `, e.g. ${areas.join(', ')}` : '';
  return `${INDEX_TABLE_COLUMNS.impact.join(', ')} (area = group of impact lines${examples}; not a switch group)`;
};

const fileNotes = (index: ProjectIndex): Record<string, string> => ({
  [INDEX_TABLE_FILES.entities]: INDEX_TABLE_COLUMNS.entities.join(', '),
  [INDEX_TABLE_FILES.edges]: INDEX_TABLE_COLUMNS.edges.join(', '),
  [INDEX_TABLE_FILES.tree]: INDEX_TABLE_COLUMNS.tree.join(', '),
  [INDEX_TABLE_FILES.impact]: impactNote(index),
  [INDEX_TABLE_FILES.docs]: `${INDEX_TABLE_COLUMNS.docs.join(', ')} (what a document points at)`,
  'FORMAT.md': 'format, before the first edit',
  'index/format/<kind>.md': 'fields and an example of the kind',
});

const fileLines = (index: ProjectIndex, fileTokens: Record<string, number>) =>
  Object.entries(fileNotes(index))
    .filter(([file]) => fileTokens[file] != null)
    .map(([file, note]) => `- ${code(file)} (${fileTokens[file] ?? 0} tok.): ${note}`);

const conditionLine = (index: ProjectIndex) =>
  index.switchKind
    ? `Condition (${code('entities.tsv')}, ${code('edges.tsv')}): ${code('+address')} only with the switch, ${code('-address')} without it, ${code('^')} from an ancestor; space = and, ${code('|')} = or.`
    : '';

export const buildIndexDoc = ({ bundle, index, fingerprint, fileTokens, toolPath }: IndexDocInput) => {
  const { project } = bundle;
  const relations = [...new Set(index.edges.map((edge) => edge.rel))].sort();
  const tool = toolPath || TOOL_PLACEHOLDER;
  const parts = [
    `# ${project.name} (${code(project.id)})`,
    project.description ?? '',
    `${FINGERPRINT_PREFIX}${fingerprint}. Entities: ${index.entities.length}, edges: ${index.edges.length}. Generated file, do not edit.`,
    `## Kinds\n\n${kindLines(bundle).join('\n')}`,
    [hierarchyLine(bundle), switchesLine(bundle, index.switchKind), targetsLine(bundle, index), viewsLine(bundle), usesLine(bundle)].filter(Boolean).join('\n'),
    documentsSection(bundle, index),
    `## Index (TSV; grep, do not read in full)\n\n${fileLines(index, fileTokens).join('\n')}`,
    [
      `Relations: ${relations.length ? relations.join(', ') : 'none'}. Address ${code('kind/id')}, item ${code('kind/id#list.key')}.`,
      conditionLine(index),
    ].filter(Boolean).join('\n'),
    `## Recipes (${code('requil')} = ${code(`node ${tool}/bin/requil.mjs`)}, ${code('.')} = this directory, grep in bash)\n\n${recipes(index).join('\n')}`,
    `After editing ${code('requil check .')} (refreshes the index); ${code('requil index . --verify')} = exit code 1 when the index is stale. Without the CLI confirm in the entity file.`,
  ];
  return `${parts.filter(Boolean).join('\n\n')}\n`;
};
