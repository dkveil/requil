import { code } from '@core/agent-docs/markdown-table';

import type { MappingCommands } from './mapping.types';

export type MappingRulesInput = { commands: MappingCommands; repoId: string | null };

export const REPO_PLACEHOLDER = '<repo id>';

export const mappingSteps = ({ commands, repoId }: MappingRulesInput): string[] => {
  const repo = repoId ?? REPO_PLACEHOLDER;
  return [
    `Read what changed: ${code(commands.mapBrief)} prints the commits and changed files since the mapped commit and the planned scope that may now be built.`,
    'Classify every change that matters for the map: a planned element that now exists, a new element nobody planned, a changed element, a removed element. Refactors, tests and styling with no visible effect need nothing.',
    `Update entities. ${code('state: built')} only together with ${code('evidence')}: ${code(`{ repo: ${repo}, file: <path in the repository> }`)}, plus ${code('endpoint')} or ${code('commit')} where useful. An unplanned new element is added as built with evidence. A removed element is deleted (fix the references ${code('check')} reports); when you are not sure it is gone, list it for the person instead.`,
    `Promote what a feature only planned. An element that exists only through a feature (an overlay of the switch or an item with a presence condition) becomes a baseline entity or item with ${code('state: built')}, ${code('evidence')} and ${code('plannedBy: <concept>/<stage or feature>')}, and leaves the feature, so it stays on the map when the concept is hidden.`,
    'Follow the code when it differs from the plan. A small difference: fix the entity and add a short note in its free notes. A large difference that changes what later stages must do: stop marking, list the affected features and stages, propose concrete edits to the stages of the concept and apply them only after the person agrees.',
    `Roll up. A feature whose planned elements are all built can be reported as built; a stage or concept is done only when all its features are. Set ${code('status: done')} on a concept only when the person confirms. Never infer done from a branch name or a commit message alone.`,
    `Finish. Set ${code('mapped')} of repository ${code(repo)} in ${code(commands.projectFile)} to the tip commit you mapped (printed by the brief), run ${code(commands.check)} (0 errors required) and report the map changes as a short list of addresses (${code('kind/id')}).`,
  ];
};

export const mappingLimits = (): string[] => [
  'Built is never claimed without evidence in code: a file, an endpoint or a commit in a tracked repository.',
  'This is not a ticket tracker: no time tracking, no assignees, no ticket states. Tickets can be created from stages elsewhere and referenced by id in a note.',
  'Mapping runs on the person\'s request or after a merge to the main branch, driven by the agent on a machine with the map; it does not run in CI.',
];

export const numbered = (items: string[]) => items.map((item, index) => `${index + 1}. ${item}`).join('\n');

export const bulleted = (items: string[]) => items.map((item) => `- ${item}`).join('\n');
