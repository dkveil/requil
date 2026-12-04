import { code } from '@core/agent-docs/markdown-table';
import { PROJECT_FILE, REPOS_LOCAL_FILE } from '@core/bundle/bundle-paths';

import { designLinkLines } from './design-links';
import { bulleted, mappingLimits, mappingSteps, numbered } from './mapping-rules';
import type { MapBriefInput, RangeStart, RepoBriefEntry, RepoChanges } from './mapping.types';
import { plannedScopeSection } from './planned-scope';

const BLOCK_SEPARATOR = '\n\n';
const SHORT_HASH_CHARS = 12;

const shortHash = (hash: string) => hash.slice(0, SHORT_HASH_CHARS);

const fenced = (lines: string[]) => ['```text', ...lines, '```'].join('\n');

const moreLine = (shown: number, total: number, what: string) => (total > shown ? [`... and ${total - shown} more ${what} (${total} in total).`] : []);

const checkoutLabel = (entry: RepoBriefEntry) => {
  if (!entry.path) return `no local checkout (no ${code('path')} in ${code(PROJECT_FILE)} or ${code(REPOS_LOCAL_FILE)})`;
  const source = entry.pathSource === 'local-file' ? REPOS_LOCAL_FILE : PROJECT_FILE;
  return entry.available ? `local checkout ${code(entry.path)} (from ${code(source)})` : `path ${code(entry.path)} from ${code(source)} does not exist on this machine`;
};

const repoLine = (entry: RepoBriefEntry) => {
  const { repo, branch } = entry;
  const role = repo.role ? ` (${repo.role})` : '';
  const mapped = repo.mapped ? `mapped up to ${code(shortHash(repo.mapped))}` : 'never mapped';
  const url = repo.url ? `, ${repo.url}` : '';
  return `${code(repo.id)}${role}: branch ${code(branch)}, ${mapped}, ${checkoutLabel(entry)}${url}.`;
};

const reposSection = (input: MapBriefInput) => {
  const head = '## Tracked repositories';
  if (input.repos.length) return [head, bulleted(input.repos.map(repoLine))].join(BLOCK_SEPARATOR);
  return [
    head,
    `None. Add the application repositories to ${code(PROJECT_FILE)} of the project:`,
    fenced(['repos:', '  - { id: web, role: frontend, path: ../web-app, branch: main }', '  - { id: api, role: backend, url: git@example.com:team/api.git }']),
    `${code('path')} is where the repository is checked out (relative to the project directory or absolute). Machines differ, so a git-ignored ${code(REPOS_LOCAL_FILE)} next to ${code(PROJECT_FILE)} can set it per machine: ${code('{ api: { path: ../../api } }')}. ${code('mapped')} records the commit up to which the map is current.`,
  ].join(BLOCK_SEPARATOR);
};

const START_LABEL: Record<RangeStart, string> = { mapped: 'from the mapped commit', since: 'from --since', recent: 'the latest commits, nothing mapped yet' };

const rangeLabel = (changes: RepoChanges) => {
  const tip = changes.tip ? code(shortHash(changes.tip)) : 'the tip';
  const range = changes.from ? `${code(shortHash(changes.from))}..${tip}` : `up to ${tip}`;
  return `${range} (${START_LABEL[changes.start]})`;
};

const changesBody = (changes: RepoChanges) => [
  `Range: ${rangeLabel(changes)}.${changes.tip ? ` Tip: ${code(changes.tip)}${changes.tipRef ? ` (${code(changes.tipRef)})` : ''}; after mapping set ${code('mapped')} to this hash.` : ''}`,
  ...changes.problems.map((problem) => `Problem: ${problem}`),
  `### Commits (${changes.commitsTotal})`,
  changes.commits.length ? [fenced(changes.commits), ...moreLine(changes.commits.length, changes.commitsTotal, 'commits')].join('\n') : 'No commits in the range.',
  `### Changed files (${changes.filesTotal})`,
  changes.files.length
    ? [fenced(changes.files.map((file) => `${file.status}\t${file.path}`)), ...moreLine(changes.files.length, changes.filesTotal, 'files')].join('\n')
    : 'No changed files in the range.',
];

const changesSection = (entry: RepoBriefEntry) => {
  const head = `## Changes in ${code(entry.repo.id)} on ${code(entry.branch)}`;
  if (!entry.changes) return [head, `Skipped: ${checkoutLabel(entry)}. Map from what the person tells you, or check out the repository and set its path.`].join(BLOCK_SEPARATOR);
  return [head, ...changesBody(entry.changes)].join(BLOCK_SEPARATOR);
};

const designSection = (input: MapBriefInput) => {
  const lines = designLinkLines(input.bundle, input.commands);
  return lines.length ? ['## Design links', ...lines] : [];
};

const rulesSection = (input: MapBriefInput) => {
  const [onlySelected] = input.selected;
  const repoId = input.selected.length === 1 && onlySelected ? onlySelected : null;
  return [
    '## Rules',
    numbered(mappingSteps({ commands: input.commands, repoId })),
    bulleted(mappingLimits()),
    `The full procedure with promotion and divergence details is the skill ${code('requil-map-code')} of the tool.`,
  ].join(BLOCK_SEPARATOR);
};

export const buildMapBrief = (input: MapBriefInput): string => {
  const { bundle, repos } = input;
  const blocks = [
    `# Map brief: ${bundle.project.name} (${bundle.project.id})`,
    `Read-only brief for updating the map after changes landed on the main branch. Project directory: ${code(bundle.root)}.`,
    reposSection(input),
    ...repos.filter((entry) => input.selected.includes(entry.repo.id)).map(changesSection),
    plannedScopeSection(bundle),
    ...designSection(input),
    rulesSection(input),
  ];
  return `${blocks.join(BLOCK_SEPARATOR)}\n`;
};
