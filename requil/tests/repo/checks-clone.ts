import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cloneProjects, parseRepoSource } from '@server/git';
import { type Check, createBareWith, fileUrl, projectYaml } from './repo-fixture';

const REJECTED_URLS = [
  '',
  '-oProxyCommand=calc',
  '--upload-pack=touch x',
  'https://github.com/owner/repo name',
  'https://github.com/owner/repo\u0007',
  'ssh://-oProxyCommand=calc/repo',
  'git@-host:owner/repo',
  'http://github.com/owner/repo',
  'ext::sh%20-c%20touch%20x',
  'C:\\maps\\repo',
  'just-a-name',
];

const ACCEPTED_URLS: [string, string, boolean][] = [
  ['owner/map', 'map', true],
  ['https://github.com/owner/map.git', 'map', true],
  ['git@github.com:owner/map.git', 'map', true],
  ['git@gitlab.example.com:team/product-map.git', 'product-map', false],
  ['ssh://git@git.example.com/team/map', 'map', false],
  ['file:///C:/shared/maps/team-map.git', 'team-map', false],
];

const checkUrls = (): Check[] => {
  const rejected = REJECTED_URLS.filter((url) => typeof parseRepoSource(url) === 'string');
  const accepted = ACCEPTED_URLS.filter(([url, name, isGitHub]) => {
    const source = parseRepoSource(url);
    return typeof source !== 'string' && source.name === name && !!source.gitHubRepo === isGitHub;
  });
  const shorthand = parseRepoSource('  owner/map  ');
  return [
    { label: `url: ${REJECTED_URLS.length} unsafe or unsupported values are rejected`, ok: rejected.length === REJECTED_URLS.length, detail: REJECTED_URLS.filter((url) => !rejected.includes(url)).join(' | ') },
    { label: `url: ${ACCEPTED_URLS.length} supported forms give the repository name and the GitHub flag`, ok: accepted.length === ACCEPTED_URLS.length, detail: `${accepted.length}` },
    { label: 'url: shorthand is trimmed and cloned over https from GitHub', ok: typeof shorthand !== 'string' && shorthand.url === 'https://github.com/owner/map.git' && shorthand.gitHubRepo === 'owner/map', detail: JSON.stringify(shorthand) },
  ];
};

const relativeDirs = (root: string | null, dirs: string[]) => (root ? dirs.map((dir) => relative(root, dir).split('\\').join('/') || '.').join(',') : '');

const checkClones = async (root: string): Promise<Check[]> => {
  const target = join(root, 'clones');
  mkdirSync(target, { recursive: true });
  const rootBare = await createBareWith(root, 'root-map', { 'project.yaml': projectYaml('root-map', 'Root map') });
  const nestedBare = await createBareWith(root, 'nested-map', {
    'alpha/project.yaml': projectYaml('alpha', 'Alpha'),
    'group/beta/project.yaml': projectYaml('beta', 'Beta'),
    'x/y/z/project.yaml': projectYaml('too-deep', 'Too deep'),
    '.hidden/project.yaml': projectYaml('hidden', 'Hidden'),
  });
  const emptyBare = await createBareWith(root, 'no-map', { 'README.md': '# Nothing here\n' });
  const first = await cloneProjects(fileUrl(rootBare), target);
  const second = await cloneProjects(fileUrl(rootBare), target);
  const nested = await cloneProjects(fileUrl(nestedBare), target);
  const none = await cloneProjects(fileUrl(emptyBare), target);
  const missing = await cloneProjects(fileUrl(join(root, 'nowhere.git')), target);
  const invalid = await cloneProjects('-x', target);
  const left = readdirSync(target).sort().join(',');
  return [
    { label: 'clone: project.yaml at the root gives the root directory', ok: first.error == null && relativeDirs(first.root, first.projectDirs) === '.', detail: first.error ?? '' },
    { label: 'clone: directory named after the repository, made unique', ok: first.root?.endsWith('root-map') === true && second.root?.endsWith('root-map-2') === true, detail: `${first.root} ${second.root}` },
    { label: 'clone: nested projects up to two levels, hidden and deeper skipped', ok: relativeDirs(nested.root, nested.projectDirs) === 'alpha,group/beta', detail: nested.error ?? relativeDirs(nested.root, nested.projectDirs) },
    { label: 'clone: no project.yaml is a 409 and the clone is removed', ok: none.error != null && none.code === 409 && !existsSync(join(target, 'no-map')), detail: none.error ?? '' },
    { label: 'clone: a failed clone is a 502 and leaves nothing', ok: missing.error != null && missing.code === 502 && !existsSync(join(target, 'nowhere')), detail: missing.error ?? '' },
    { label: 'clone: an invalid URL is a 400 before running git', ok: invalid.error != null && invalid.code === 400 },
    { label: 'clone: only the successful clones remain', ok: left === 'nested-map,root-map,root-map-2', detail: left },
  ];
};

export const cloneChecks = async (root: string): Promise<Check[]> => [...checkUrls(), ...(await checkClones(root))];
