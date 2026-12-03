import { entityFilePath, INDEX_FILE } from '@core/bundle/bundle-paths';
import type { ImpactGroup } from '@core/impact';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ProjectFiles } from '@core/model';
import { createSwitchEngine, type SwitchEngine } from '@core/switches';

export type ConceptBriefInput = { bundle: Bundle; files: ProjectFiles; concept: ConceptDef; featureIds: string[] };

type BriefContext = { files: ProjectFiles; engine: SwitchEngine; kind: string };

const MIN_FENCE_LENGTH = 3;
const FENCE_LANGUAGE = 'markdown';
const CARD_COMMAND = 'node bin/blueprint.mjs card <project dir> <address>';
const BLOCK_SEPARATOR = '\n\n';

const code = (text: string) => `\`${text}\``;

const unique = (values: string[]) => [...new Set(values)];

const addressOf = ({ kind }: BriefContext, id: string) => (kind ? formatAddress(kind, id) : id);

const nameOf = ({ engine }: BriefContext, id: string) => engine.switchView(id)?.name || id;

const fenceFor = (text: string) => {
  const longestRun = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length));
  return '`'.repeat(Math.max(MIN_FENCE_LENGTH, longestRun + 1));
};

const filledGroups = (context: BriefContext, id: string): ImpactGroup[] => context.engine.impact(id).groups.filter((group) => group.lines.length);

const impactBullets = (groups: ImpactGroup[]) =>
  groups.flatMap((group) => [
    `- ${group.title}:`,
    ...group.lines.map((line) => `  - ${line.text}${line.target ? ` (${code(formatAddress(line.target.kind, line.target.id))})` : ''}`),
  ]);

const factBullets = (context: BriefContext, id: string) => {
  const cost = context.engine.cost(id).label;
  const requires = context.engine.switchView(id)?.requires ?? [];
  return [
    ...(cost ? [`- Cost: ${cost}`] : []),
    ...(requires.length ? [`- Requires: ${requires.map((required) => code(addressOf(context, required))).join(', ')}`] : []),
    `- Open questions: ${context.engine.openCount(id)}`,
  ];
};

const fileBlock = (context: BriefContext, id: string) => {
  const file = entityFilePath(context.kind, id);
  const text = context.files[file];
  if (text == null) return `File ${code(file)} is missing.`;
  const body = text.trimEnd();
  const fence = fenceFor(body);
  return [`File ${code(file)}:`, '', `${fence}${FENCE_LANGUAGE}`, body, fence].join('\n');
};

const featureSection = (context: BriefContext, id: string) =>
  [
    `### ${nameOf(context, id)} (${code(addressOf(context, id))})`,
    [...factBullets(context, id), ...impactBullets(filledGroups(context, id))].join('\n'),
    fileBlock(context, id),
  ].join(BLOCK_SEPARATOR);

const filesToRead = (context: BriefContext, selected: string[]) => {
  const featureFiles = selected.map((id) => entityFilePath(context.kind, id));
  const targetFiles = selected.flatMap((id) =>
    filledGroups(context, id).flatMap((group) => group.lines.flatMap((line) => (line.target ? [entityFilePath(line.target.kind, line.target.id)] : []))),
  );
  return unique([...featureFiles, ...targetFiles]).filter((file) => context.files[file] != null);
};

const headBlocks = ({ bundle, concept }: ConceptBriefInput) => {
  const group = concept.group ? ` Group: ${concept.group}.` : '';
  return [
    `# Concept: ${concept.name} (${concept.id})`,
    `Status: ${concept.status}. Project: ${bundle.project.name} (${bundle.project.id}).${group}`,
    ...(concept.summary ? [concept.summary.trim()] : []),
  ];
};

const usageBlock = (bundle: Bundle) =>
  [
    '## How to use this brief',
    [
      `- The product map lives in the project directory${bundle.root ? ` (${code(bundle.root)})` : ''}.`,
      `- Start with ${code(INDEX_FILE)} in that directory.`,
      `- An address ${code('kind/id')} is the file ${code(entityFilePath('<kind>', '<id>'))}.`,
      `- ${code(CARD_COMMAND)} prints one entity with its relations.`,
    ].join('\n'),
  ].join(BLOCK_SEPARATOR);

export const buildConceptBrief = (input: ConceptBriefInput): string => {
  const { bundle, files, concept, featureIds } = input;
  const engine = createSwitchEngine(bundle);
  const context: BriefContext = { files, engine, kind: engine.config?.kind ?? '' };
  const wanted = new Set(featureIds);
  const all = unique(concept.features);
  const selected = all.filter((id) => wanted.has(id));
  const rest = all.filter((id) => !wanted.has(id));
  const toRead = filesToRead(context, selected);
  const blocks = [
    ...headBlocks(input),
    usageBlock(bundle),
    `## Scope: ${selected.length} of ${all.length} features selected`,
    ...selected.map((id) => featureSection(context, id)),
    ...(rest.length ? [`## Not selected (${rest.length})`, rest.map((id) => `- ${nameOf(context, id)} (${code(addressOf(context, id))})`).join('\n')] : []),
    ...(toRead.length ? ['## Files to read', toRead.map((file) => `- ${code(file)}`).join('\n')] : []),
  ];
  return `${blocks.join(BLOCK_SEPARATOR)}\n`;
};
