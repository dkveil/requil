import { entityFilePath, INDEX_FILE } from '@core/bundle/bundle-paths';
import type { ImpactGroup } from '@core/impact';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ConceptStage, ProjectFiles } from '@core/model';
import { createSwitchEngine, type SwitchEngine } from '@core/switches';
import { conceptStages, stageAddress, unplannedFeatures } from './concept-stages';
import { areaBriefBlocks } from './area-brief';
import { relatedDocumentsBlocks } from './related-documents';

export type ConceptBriefInput = { bundle: Bundle; files: ProjectFiles; concept: ConceptDef; featureIds: string[]; stage?: ConceptStage | null };

type BriefContext = { files: ProjectFiles; engine: SwitchEngine; kind: string };

const MIN_FENCE_LENGTH = 3;
const FENCE_LANGUAGE = 'markdown';
const CARD_COMMAND = 'node bin/requil.mjs card <project dir> <address>';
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

const headingOf = (concept: ConceptDef, stage: ConceptStage | null) => {
  const heading = `# Concept: ${concept.name} (${concept.id})`;
  if (!stage) return heading;
  const stages = conceptStages(concept);
  return `${heading}, stage ${stages.findIndex((candidate) => candidate.id === stage.id) + 1} of ${stages.length}: ${stage.name} (${stageAddress(concept.id, stage.id)})`;
};

const headBlocks = ({ bundle, concept, stage = null }: ConceptBriefInput) => {
  const group = concept.group ? ` Group: ${concept.group}.` : '';
  return [
    headingOf(concept, stage),
    `Status: ${concept.status}. Project: ${bundle.project.name} (${bundle.project.id}).${group}`,
    ...(concept.summary ? [concept.summary.trim()] : []),
    ...(stage?.summary?.trim() ? [`Stage: ${stage.summary.trim()}`] : []),
    ...(stage?.notes?.trim() ? ['## Stage notes', stage.notes.trim()] : []),
  ];
};

const namesOf = (context: BriefContext, ids: string[]) => (ids.length ? ids.map((id) => nameOf(context, id)).join(', ') : 'no features');

const planBlocks = (context: BriefContext, concept: ConceptDef, current: ConceptStage | null) => {
  const stages = conceptStages(concept);
  if (!stages.length) return [];
  const unplanned = unplannedFeatures(concept);
  const lines = stages.map((stage, index) => {
    const marker = stage.id === current?.id ? ' (this brief)' : '';
    return `${index + 1}. ${stage.name} (${code(stageAddress(concept.id, stage.id))})${marker}: ${namesOf(context, stage.features)}`;
  });
  return [
    `## Plan: ${stages.length} ${stages.length === 1 ? 'stage' : 'stages'} in order of work`,
    [...lines, ...(unplanned.length ? [`- Not planned: ${namesOf(context, unplanned)}`] : [])].join('\n'),
  ];
};

const scopeOf = (concept: ConceptDef, stage: ConceptStage | null) => {
  const all = unique(concept.features);
  if (!stage) return all;
  const inStage = new Set(stage.features);
  return all.filter((id) => inStage.has(id));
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
  const { bundle, files, concept, featureIds, stage = null } = input;
  const engine = createSwitchEngine(bundle);
  const context: BriefContext = { files, engine, kind: engine.config?.kind ?? '' };
  const wanted = new Set(featureIds);
  const all = scopeOf(concept, stage);
  const selected = all.filter((id) => wanted.has(id));
  const rest = all.filter((id) => !wanted.has(id));
  const toRead = filesToRead(context, selected);
  const blocks = [
    ...headBlocks(input),
    usageBlock(bundle),
    ...planBlocks(context, concept, stage),
    `## Scope: ${selected.length} of ${all.length} features selected`,
    ...selected.map((id) => featureSection(context, id)),
    ...(rest.length ? [`## Not selected (${rest.length})`, rest.map((id) => `- ${nameOf(context, id)} (${code(addressOf(context, id))})`).join('\n')] : []),
    ...areaBriefBlocks(bundle, concept, stage),
    ...relatedDocumentsBlocks(bundle, concept, stage),
    ...(toRead.length ? ['## Files to read', toRead.map((file) => `- ${code(file)}`).join('\n')] : []),
  ];
  return `${blocks.join(BLOCK_SEPARATOR)}\n`;
};
