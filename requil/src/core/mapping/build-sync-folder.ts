import { code } from '@core/agent-docs/markdown-table';
import { PROJECT_FILE, REPOS_LOCAL_FILE } from '@core/bundle/bundle-paths';

import { bulleted, mappingLimits, mappingSteps, numbered } from './mapping-rules';
import type { MappingCommands, SyncHookInput } from './mapping.types';
import syncScriptTemplate from './requil-sync.sh?raw';
import { BLOCK_SEPARATOR, SYNC_SKILL_NAME, syncDesignSection, syncFrontMatter, syncWhenItems } from './sync-parts';

export const SYNC_SKILL_FILE = 'SKILL.md';
export const SYNC_SCRIPT_FILE = 'scripts/requil-sync.sh';
export const SYNC_LOCAL_FILE = '.requil.local';

export type SyncFolderFiles = Record<string, string>;

const SYNC = 'sync';
const MAP = '<map>';
const CRLF_PATTERN = /\r\n/g;
const SINGLE_QUOTE_PATTERN = /'/g;

const shellQuote = (value: string) => `'${value.replace(SINGLE_QUOTE_PATTERN, `'\\''`)}'`;

export const buildSyncScript = ({ bundle, repo, projectPath, toolPath }: SyncHookInput) => {
  const values: Record<string, string> = {
    '@@REPO_ID@@': repo.id,
    '@@PROJECT_ID@@': bundle.project.id,
    '@@MAP_DIR@@': projectPath ?? '',
    '@@TOOL_DIR@@': toolPath ?? '',
  };
  return Object.entries(values).reduce((text, [marker, value]) => text.replace(marker, () => shellQuote(value)), syncScriptTemplate.replace(CRLF_PATTERN, '\n'));
};

const folderCommands = (): MappingCommands => ({
  mapBrief: `${SYNC} brief`,
  check: `${SYNC} check`,
  entitySet: `${SYNC} requil entity set .`,
  projectFile: `${MAP}/${PROJECT_FILE}`,
});

const defaultsClause = ({ projectPath, toolPath }: SyncHookInput) => {
  const known = [projectPath ? `the map ${code(projectPath)}` : null, toolPath ? `the tool ${code(toolPath)}` : null].filter((item): item is string => !!item);
  if (!known.length) return 'and nothing else: no paths were known when this skill was generated, so the variables or the file must give them';
  return `then the paths known when this skill was generated (${known.join(', ')}, relative to that root)`;
};

const intro = (input: SyncHookInput) => {
  const { bundle, repo } = input;
  const role = repo.role ? ` (${repo.role})` : '';
  return [
    `This repository is tracked as ${code(repo.id)}${role} in the Requil project ${code(bundle.project.id)} (${bundle.project.name}).`,
    `${code(SYNC)} in this text = ${code(`sh <skill>/${SYNC_SCRIPT_FILE}`)}, where ${code('<skill>')} is the folder of this ${code(SYNC_SKILL_FILE)}; from the root of this repository usually ${code(`sh .claude/skills/${SYNC_SKILL_NAME}/${SYNC_SCRIPT_FILE}`)}.`,
    `The root of this repository is the git repository that holds the script (or ${code('REQUIL_APP_ROOT')} when set), whatever the current directory. The script finds the map project and the Requil tool on this machine: first the environment variables ${code('REQUIL_MAP_DIR')} and ${code('REQUIL_TOOL_DIR')}, then the same keys in the git-ignored file ${code(SYNC_LOCAL_FILE)} in that root (${code('KEY=value')} lines, paths absolute or relative to that root; a copy tracked by git is ignored), ${defaultsClause(input)}. It never runs a tool path taken from the map's ${code('INDEX.md')}.`,
  ].join(' ');
};

const newMachineSteps = ({ repo }: SyncHookInput) => [
  `${code(`${SYNC} doctor`)} prints the map directory (${code('map:')}), the tool (${code('tool:')}) and where each came from, the node version against what the tool needs, the ${code('check')} result of the map and whether the map knows where this repository is checked out. It ends with ${code('OK: ready')} (exit code 0), or with ${code('FAILED')} (exit code 1) after one ${code('problem:')} line per missing piece, each with its fix.`,
  `A path is missing: ${code(`${SYNC} init`)} writes ${code(SYNC_LOCAL_FILE)} with the keys ${code('REQUIL_MAP_DIR')} and ${code('REQUIL_TOOL_DIR')} and makes sure git ignores it (an existing file is kept). Fill in the paths, or export the variables instead.`,
  `The map does not know this checkout: add ${code(`${repo.id}: { path: <root of this repository> }`)} to ${code(REPOS_LOCAL_FILE)} next to ${code(PROJECT_FILE)} of the map, and keep that file git-ignored in the map repository.`,
  `Run ${code(`${SYNC} doctor`)} again until it ends with ${code('OK: ready')}.`,
];

const commandNotes = ({ repo }: SyncHookInput) => [
  `${code('brief')} is ${code('map-brief')} of the map for this repository (${code(`--repo ${repo.id}`)}); ${code('check')} validates the map, refreshes its index and must end with 0 errors.`,
  `${code('requil <command> . ...')} runs any command of the tool inside the map directory, so ${code('.')} is the map, for example ${code(`${SYNC} requil entity set . <kind/id> --set state=built --set "evidence={ repo: ${repo.id}, file: <path in this repository> }"`)}.`,
  `${code(MAP)} below is the map directory that ${code('doctor')} prints as ${code('map:')}; edit the map files there.`,
  `Exit codes: ${code('0')} done, ${code('1')} the tool reported an error or ${code('doctor')} found a problem, ${code('2')} wrong usage, ${code('3')} the map or the tool was not found (run ${code('doctor')}), ${code('4')} ${code('node')} is not on the path.`,
];

const skillText = (input: SyncHookInput) => {
  const commands = folderCommands();
  return [
    syncFrontMatter(input),
    `# ${SYNC_SKILL_NAME}: keep the product map current`,
    `On a new machine run ${code(`${SYNC} doctor`)} first and fix what it reports (see "On a new machine").`,
    intro(input),
    '## On a new machine',
    numbered(newMachineSteps(input)),
    '## When',
    bulleted(syncWhenItems(input)),
    '## Commands',
    ['```sh', `${SYNC} doctor`, `${SYNC} init`, `${SYNC} brief`, `${SYNC} brief --since <rev>`, `${SYNC} check`, `${SYNC} requil card . <kind/id>`, '```'].join('\n'),
    bulleted(commandNotes(input)),
    '## Procedure',
    numbered(mappingSteps({ commands, repoId: input.repo.id })),
    ...syncDesignSection(input, commands, '##'),
    '## Limits',
    bulleted(mappingLimits()),
    '## More',
    bulleted([
      `The skill ${code('requil-map-code')} (installed with ${code('skills install --user')}, or ${code('<tool>/../skills/requil-map-code/SKILL.md')} where ${code('<tool>')} is the ${code('tool:')} line of ${code('doctor')}): promotion of planned elements, divergence from the plan, first-time mapping.`,
      `The skill ${code('requil-edit')}: how to change entities without breaking the files.`,
      `${code(`${MAP}/INDEX.md`)}: the map of the project.`,
    ]),
  ].join(BLOCK_SEPARATOR);
};

export const buildSyncFolder = (input: SyncHookInput): SyncFolderFiles => ({
  [SYNC_SKILL_FILE]: `${skillText(input)}\n`,
  [SYNC_SCRIPT_FILE]: buildSyncScript(input),
});
