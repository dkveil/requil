import { code } from '@core/agent-docs/markdown-table';

import { designLinkLines } from './design-links';
import type { MappingCommands, SyncHookInput } from './mapping.types';

export const SYNC_SKILL_NAME = 'requil-sync';

export const BLOCK_SEPARATOR = '\n\n';

export const syncDescription = ({ bundle, repo, branch }: SyncHookInput) =>
  `Keeps the Requil product map "${bundle.project.name}" current with this repository (tracked as ${repo.id}). Use after work is merged or pushed to ${branch} (the main branch), and when asked to sync the map, update the map or mark planned scope as built.`;

export const syncFrontMatter = (input: SyncHookInput) => ['---', `name: ${SYNC_SKILL_NAME}`, `description: ${JSON.stringify(syncDescription(input))}`, '---'].join('\n');

export const syncWhenItems = ({ branch }: SyncHookInput) => [
  `After work is merged or pushed to ${code(branch)}: update the local ${code(branch)} first so the brief sees the merged commits.`,
  'When the person asks to sync or update the map, or to mark planned scope as built.',
  'Not for work that only exists on a feature branch, and not in CI: the map follows the main branch and lives on the machine of the person.',
];

export const syncDesignSection = (input: SyncHookInput, commands: MappingCommands, level: string) => {
  const lines = designLinkLines(input.bundle, commands);
  return lines.length ? [`${level} Design links`, ...lines] : [];
};
