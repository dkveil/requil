import { closestNames } from '@core/index';

import type { ParsedArgs } from './parse-args';

const QUERY_FLAGS = ['limit', 'offset', 'budget', 'json'];

export const COMMAND_FLAGS: Record<string, string[]> = {
  check: ['no-write', 'json'],
  export: ['out'],
  'import-json': [],
  index: ['verify'],
  find: ['kind', ...QUERY_FLAGS],
  list: ['where', 'fields', ...QUERY_FLAGS],
  show: ['brief', 'sections', ...QUERY_FLAGS],
  card: QUERY_FLAGS,
  refs: ['in', 'out', 'rel', 'kind', ...QUERY_FLAGS],
  path: QUERY_FLAGS,
  subtree: ['depth', ...QUERY_FLAGS],
  impact: QUERY_FLAGS,
  changes: ['since', 'kind', ...QUERY_FLAGS],
  concept: ['features', 'selected', 'stage', 'stages', 'concept', 'name', 'new-stage', 'set', 'dry-run', 'switch', 'remove'],
  new: ['id', 'name', 'template', 'copy', 'registry'],
  'map-brief': ['repo', 'since'],
  hook: ['repo', 'format', 'out', 'out-dir', 'force'],
  pack: ['samples', 'skip-existing', 'dry-run'],
  entity: ['id', 'set', 'unset', 'force', 'under', 'after'],
  skills: ['project', 'user', 'agent', 'link', 'force', 'dry-run'],
};

const flagList = (flags: string[]) => (flags.length ? flags.map((flag) => `--${flag}`).join(', ') : 'none');

export const unknownFlagError = (command: string, parsed: ParsedArgs): string | null => {
  const allowed = COMMAND_FLAGS[command] ?? [];
  const unknown = Object.keys(parsed.flags).find((flag) => !allowed.includes(flag));
  if (unknown == null) return null;
  const [closest] = closestNames(allowed, unknown, 1);
  const hint = closest ? ` Did you mean --${closest}?` : '';
  return `Unknown flag --${unknown} for command ${command}.${hint} Allowed: ${flagList(allowed)}.`;
};
