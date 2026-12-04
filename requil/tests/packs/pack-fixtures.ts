import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

export type Check = { label: string; ok: boolean; detail?: string };

export type ModuleRuntime = { loadModule: (file: string) => Promise<unknown> };

export const REPO_ROOT = resolve(import.meta.dirname, '../../..');
export const PACKS_ROOT = join(REPO_ROOT, 'templates/packs');
export const EMPTY_TEMPLATE = join(REPO_ROOT, 'templates/projects/empty');
export const SHIPPED_PACKS = ['data-model', 'decision-log', 'docs', 'release-notes', 'user-flows'];
export const PROJECT_COMMENT = '# the starter project, kept by pack installs';
export const VIEWS_COMMENT = '# tabs in order';

export const COMMENTED_PROJECT = [
  PROJECT_COMMENT,
  'id: pack-sample',
  'name: Pack sample',
  `views: [elements] ${VIEWS_COMMENT}`,
  'description: A project with comments.',
  '',
].join('\n');

const IGNORED_SNAPSHOT_ENTRIES = new Set(['INDEX.md', 'FORMAT.md', 'index']);

const writeFiles = (dir: string, files: Record<string, string>) => {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text, 'utf8');
  }
};

export const withProject = async <T>(run: (dir: string) => Promise<T> | T, extra: Record<string, string> = {}): Promise<T> => {
  const root = mkdtempSync(join(tmpdir(), 'requil-packs-'));
  const dir = join(root, 'pack-sample');
  try {
    cpSync(EMPTY_TEMPLATE, dir, { recursive: true });
    rmSync(join(dir, 'template.yaml'));
    writeFiles(dir, { 'project.yaml': COMMENTED_PROJECT, ...extra });
    return await run(dir);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

export const withPacksRoot = async <T>(packs: Record<string, Record<string, string>>, run: (root: string) => Promise<T>): Promise<T> => {
  const root = mkdtempSync(join(tmpdir(), 'requil-packs-root-'));
  try {
    for (const [id, files] of Object.entries(packs)) writeFiles(join(root, id), files);
    return await run(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};

export const snapshot = (dir: string, relative = ''): Record<string, string> =>
  Object.fromEntries(
    readdirSync(join(dir, relative), { withFileTypes: true }).flatMap((entry) => {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (!relative && IGNORED_SNAPSHOT_ENTRIES.has(entry.name)) return [];
      return entry.isDirectory() ? Object.entries(snapshot(dir, path)) : [[path, readFileSync(join(dir, path), 'utf8')]];
    }),
  );

export const read = (dir: string, path: string) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : '');

export const keyOrder = (text: string) => (text.match(/^[a-z]+(?=:)/gm) ?? []).join(',');

export const NEEDY_PACK = {
  'template.yaml': [
    'schema: 1',
    'id: needy',
    'type: pack',
    'name: Needy pack',
    'description: Needs a kind the empty project does not have.',
    'version: 0.2.0',
    'requil: ">=0.1.0"',
    'tags: [test]',
    'license: MIT',
    'contents: { kinds: [note], cards: [], views: [], details: false, plugins: [], sample_entities: 0 }',
    'requires: { kinds: [screen, element] }',
    '',
  ].join('\n'),
  'kinds/note.yaml': 'id: note\nname: Note\nidField: id\nfields:\n  name: { type: string, required: true }\n  screen: { type: ref, kind: screen }\n',
};
