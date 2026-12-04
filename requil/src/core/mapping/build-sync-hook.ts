import { code } from '@core/agent-docs/markdown-table';
import { PROJECT_FILE } from '@core/bundle/bundle-paths';

import { designLinkLines } from './design-links';
import { bulleted, mappingLimits, mappingSteps, numbered } from './mapping-rules';
import type { MappingCommands, SyncHookInput } from './mapping.types';

export const SYNC_SKILL_NAME = 'requil-sync';

const TOOL_PLACEHOLDER = '<path to the Requil tool>';
const PROJECT_PLACEHOLDER = '<path to the map project>';
const BLOCK_SEPARATOR = '\n\n';
const CLI_ENTRY = 'bin/requil.mjs';

const skillFile = (toolPath: string, skill: string) => `${toolPath === '.' ? '..' : `${toolPath}/..`}/skills/${skill}/SKILL.md`;

const shellPath = (path: string) => (/\s/.test(path) ? `"${path}"` : path);

export const mappingCommands = (toolPath: string, projectPath: string, repoId: string | null): MappingCommands => {
  const cli = `node ${shellPath(toolPath === '.' ? CLI_ENTRY : `${toolPath}/${CLI_ENTRY}`)}`;
  const project = shellPath(projectPath);
  return {
    mapBrief: `${cli} map-brief ${project}${repoId ? ` --repo ${repoId}` : ''}`,
    check: `${cli} check ${project}`,
    entitySet: `${cli} entity set ${project}`,
    projectFile: `${projectPath}/${PROJECT_FILE}`,
  };
};

const description = ({ bundle, repo, branch }: SyncHookInput) =>
  `Keeps the Requil product map "${bundle.project.name}" current with this repository (tracked as ${repo.id}). Use after work is merged or pushed to ${branch} (the main branch), and when asked to sync the map, update the map or mark planned scope as built.`;

const intro = (input: SyncHookInput, tool: string, project: string) => {
  const { bundle, repo } = input;
  const role = repo.role ? ` (${repo.role})` : '';
  const placeholders = input.projectPath && input.toolPath ? [] : ['Replace the placeholders in angle brackets with the paths on this machine, relative to the root of this repository.'];
  return [
    `This repository is tracked as ${code(repo.id)}${role} in the Requil project ${code(bundle.project.id)} (${bundle.project.name}). The map lives in ${code(project)} and the tool in ${code(tool)}, both relative to the root of this repository. Run the commands from that root.`,
    ...placeholders,
  ].join(' ');
};

const whenItems = ({ branch }: SyncHookInput) => [
  `After work is merged or pushed to ${code(branch)}: update the local ${code(branch)} first so the brief sees the merged commits.`,
  'When the person asks to sync or update the map, or to mark planned scope as built.',
  'Not for work that only exists on a feature branch, and not in CI: the map follows the main branch and lives on the machine of the person.',
];

const designSection = (input: SyncHookInput, commands: MappingCommands, level: string) => {
  const lines = designLinkLines(input.bundle, commands);
  return lines.length ? [`${level} Design links`, ...lines] : [];
};

const sections = (input: SyncHookInput, level: string) => {
  const tool = input.toolPath ?? TOOL_PLACEHOLDER;
  const project = input.projectPath ?? PROJECT_PLACEHOLDER;
  const commands = mappingCommands(tool, project, input.repo.id);
  return [
    intro(input, tool, project),
    `${level} When`,
    bulleted(whenItems(input)),
    `${level} Commands`,
    ['```sh', commands.mapBrief, commands.check, '```'].join('\n'),
    `${level} Procedure`,
    numbered(mappingSteps({ commands, repoId: input.repo.id })),
    ...designSection(input, commands, level),
    `${level} Limits`,
    bulleted(mappingLimits()),
    `${level} More`,
    bulleted([
      `${code(skillFile(tool, 'requil-map-code'))}: promotion of planned elements, divergence from the plan, first-time mapping.`,
      `${code(skillFile(tool, 'requil-edit'))}: how to change entities without breaking the files.`,
      `${code(`${project}/INDEX.md`)}: the map of the project.`,
    ]),
  ];
};

const skillText = (input: SyncHookInput) =>
  [
    ['---', `name: ${SYNC_SKILL_NAME}`, `description: ${JSON.stringify(description(input))}`, '---'].join('\n'),
    `# ${SYNC_SKILL_NAME}: keep the product map current`,
    ...sections(input, '##'),
  ].join(BLOCK_SEPARATOR);

const agentsText = (input: SyncHookInput) =>
  [`## Requil map sync (${code(input.repo.id)})`, description(input), ...sections(input, '###')].join(BLOCK_SEPARATOR);

export const buildSyncHook = (input: SyncHookInput): string => `${input.format === 'agents' ? agentsText(input) : skillText(input)}\n`;
