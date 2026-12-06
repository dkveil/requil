import { code } from '@core/agent-docs/markdown-table';
import { conceptStages, entityTitleOf, stageAddress, stageTemporaries } from '@core/concepts';
import { formatAddress } from '@core/index/address';
import type { Bundle, ConceptDef, ConceptStage, Entity } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { projectPlanNodes, stageAreas, type ProjectPlanNode } from '@core/views/project-plans';
import { mappingCommands } from './build-sync-hook';
import { mappingLimits, numbered, REPO_PLACEHOLDER } from './mapping-rules';

export type BuiltPromptInput = { bundle: Bundle; concept: ConceptDef; stage: ConceptStage; nodes?: ProjectPlanNode[] };

const BLOCK_SEPARATOR = '\n\n';
const TOOL_DIR = '.';
const PROJECT_PLACEHOLDER = '<project dir>';
const BUILT_MARK = ' [built]';

const addressOf = (entity: Entity) => code(formatAddress(entity.kind, entity.id));

const repoIdOf = (bundle: Bundle) => {
  const repos = bundle.project.repos ?? [];
  if (repos.length === 1) return repos[0]?.id ?? null;
  return null;
};

const evidenceValue = (bundle: Bundle) => {
  const repos = bundle.project.repos ?? [];
  if (!repos.length) return '{ file: <path in the repository> }';
  return `{ repo: ${repoIdOf(bundle) ?? REPO_PLACEHOLDER}, file: <path in the repository> }`;
};

const areaLines = (bundle: Bundle, nodes: ProjectPlanNode[], concept: ConceptDef, stage: ConceptStage) => {
  const areas = stageAreas(nodes, concept.id, stage.id);
  if (!areas.length) return ['No area of a tree is planned in this stage yet.'];
  return areas.flatMap((area) => {
    const steps = nodes.filter((node) => node.area === area.entity && node.plan?.stageId === stage.id && node.plan.conceptId === concept.id);
    return [
      `- ${entityTitleOf(bundle, area.entity)} (${addressOf(area.entity)}): ${area.steps} ${area.steps === 1 ? 'step' : 'steps'}, ${area.built} built`,
      ...steps.map((node) => `  - ${entityTitleOf(bundle, node.entity)} (${addressOf(node.entity)})${node.isBuilt ? BUILT_MARK : ''}`),
    ];
  });
};

const switchLines = (bundle: Bundle, stage: ConceptStage) => {
  const kind = loadSwitchesConfig(bundle).config?.kind ?? '';
  if (!stage.features.length) return ['None: this stage is planned through areas only.'];
  return stage.features.map((id) => {
    const entity = (bundle.entities[kind] ?? []).find((candidate) => candidate.id === id);
    return `- ${entity ? entityTitleOf(bundle, entity) : id} (${code(kind ? formatAddress(kind, id) : id)})`;
  });
};

const temporaryLines = (bundle: Bundle, concept: ConceptDef, stage: ConceptStage) => {
  const { starting, ending } = stageTemporaries(bundle, concept, stage);
  return [
    ...starting.map(({ entity, end }) => `- ${entityTitleOf(bundle, entity)} (${addressOf(entity)}): a stop gap built in this stage, ${end ? `removed in ${end.stageName}` : 'its end is not decided yet'}`),
    ...ending.map((entity) => `- ${entityTitleOf(bundle, entity)} (${addressOf(entity)}): removed in this stage; if it is gone from the code, delete it from the map, otherwise list it in your report`),
  ];
};

const procedure = (bundle: Bundle) => {
  const commands = mappingCommands(TOOL_DIR, bundle.root || PROJECT_PLACEHOLDER, repoIdOf(bundle));
  const cardCommand = `node bin/requil.mjs card ${bundle.root || PROJECT_PLACEHOLDER} <kind/id>`;
  return numbered([
    `Read what changed: ${code(commands.mapBrief)} prints the commits and changed files since the mapped commit and the planned scope that may now be built. Read the diffs you need with git yourself.`,
    `Go through every step listed under the planned areas that is not marked ${code('[built]')}. ${code(cardCommand)} prints one with its relations. Look for it in the code: the screen, route, component, endpoint or table it describes.`,
    `Found in the code: ${code(`${commands.entitySet} <kind/id> --set state=built --set "evidence=${evidenceValue(bundle)}"`)}. Add ${code('endpoint')} or ${code('commit')} to the evidence where useful. Never set ${code('state: built')} without evidence you have seen.`,
    'Not found, or not sure: leave the step untouched and list it in your report with what you looked for.',
    `Switches of the stage: an element that exists only through a switch and is now built is promoted to the baseline with ${code('plannedBy')} (skill ${code('requil-map-code')}, ${code('reference/promotion.md')}). A switch whose planned elements are all built can be reported as built.`,
    'When the code differs from the plan in a way that changes what later stages must do, stop marking, list what is affected and propose edits to the stages; apply them only after the person agrees.',
    `Finish: run ${code(commands.check)} (0 errors, no new ${code('state-without-evidence')}) and report two short lists of addresses (${code('kind/id')}): marked as built, and left untouched with the reason.`,
  ]);
};

const heading = (concept: ConceptDef, stage: ConceptStage) => {
  const stages = conceptStages(concept);
  const position = stages.findIndex((candidate) => candidate.id === stage.id) + 1;
  return [
    `# Mark as built after merge: ${stage.name} (${code(stageAddress(concept.id, stage.id))})`,
    `Concept ${concept.name} (${code(concept.id)}), stage ${position} of ${stages.length}.`,
  ];
};

export const buildBuiltPrompt = ({ bundle, concept, stage, nodes = projectPlanNodes(bundle) }: BuiltPromptInput): string => {
  const temporaries = temporaryLines(bundle, concept, stage);
  const blocks = [
    ...heading(concept, stage),
    `Project: ${bundle.project.name} (${code(bundle.project.id)})${bundle.root ? `, directory ${code(bundle.root)}` : ''}. Run the commands from the Requil tool directory.`,
    ...(stage.summary?.trim() ? [`Stage: ${stage.summary.trim()}`] : []),
    'The work of this stage has been merged to the main branch. Check which of its planned parts now exist in the code and mark exactly those as built. The map follows the code: what you cannot find stays as it is.',
    '## Planned areas',
    areaLines(bundle, nodes, concept, stage).join('\n'),
    '## Switches of the stage',
    switchLines(bundle, stage).join('\n'),
    ...(temporaries.length ? ['## Temporary areas', temporaries.join('\n')] : []),
    '## What to do',
    procedure(bundle),
    '## Rules',
    [
      ...mappingLimits().slice(0, 1),
      'Never infer built from a branch name, a commit message or a ticket alone.',
      `The full procedure is the skill ${code('requil-map-code')}; editing entities is the skill ${code('requil-edit')}.`,
    ]
      .map((item) => `- ${item}`)
      .join('\n'),
  ];
  return `${blocks.join(BLOCK_SEPARATOR)}\n`;
};
