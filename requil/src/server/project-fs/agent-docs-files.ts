import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative as relativePath } from 'node:path';

import { buildAgentFiles, FORMAT_DOC_FILE, INDEX_DIR, INDEX_DOC_FILE } from '@core/agent-docs';
import { buildProjectIndex, resolveIndexSettings, type IndexSettings, type ProjectIndex } from '@core/index';
import type { Bundle, ProjectFiles } from '@core/model';
import { resolveToolRoot } from '@server/registry';

import { loadProject } from './load-project';
import { readProjectFiles } from './read-project-files';

const FINGERPRINT_CHARS = 12;

export type IndexedProject = { bundle: Bundle; settings: IndexSettings; fingerprint: string; index: ProjectIndex };

export type AgentDocsPaths = { index: string; format: string; files: string[] };

export const sourceFingerprint = (files: ProjectFiles) => {
  const hash = createHash('sha256');
  for (const path of Object.keys(files).sort()) hash.update(`${path}\n${files[path] ?? ''}\n`);
  return hash.digest('hex').slice(0, FINGERPRINT_CHARS);
};

export const indexProject = (bundle: Bundle): IndexedProject => {
  const files = readProjectFiles(bundle.root);
  const settings = resolveIndexSettings(bundle);
  return { bundle, settings, fingerprint: sourceFingerprint(files), index: buildProjectIndex(bundle, settings) };
};

export const loadIndexedProject = (dir: string) => indexProject(loadProject(dir));

const BACKSLASH_PATTERN = /\\/g;
const TRAILING_SLASH_PATTERN = /\/$/;

export const toolPathFrom = (projectRoot: string): string | null => {
  const path = relativePath(projectRoot, resolveToolRoot()).replace(BACKSLASH_PATTERN, '/').replace(TRAILING_SLASH_PATTERN, '');
  return path && !isAbsolute(path) ? path : null;
};

const expectedFiles = (indexed: IndexedProject) => buildAgentFiles({ ...indexed, toolPath: toolPathFrom(indexed.bundle.root) });

const listIndexFiles = (root: string, relative = INDEX_DIR): string[] => {
  const dir = join(root, relative);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${relative}/${entry.name}`;
    return entry.isDirectory() ? listIndexFiles(root, path) : [path];
  });
};

const readIfExists = (path: string) => (existsSync(path) ? readFileSync(path, 'utf8') : null);

export const staleAgentDocs = (indexed: IndexedProject): string[] => {
  const root = indexed.bundle.root;
  const expected = expectedFiles(indexed);
  const changed = Object.entries(expected).filter(([path, text]) => readIfExists(join(root, path)) !== text).map(([path]) => path);
  const extra = listIndexFiles(root).filter((path) => !(path in expected));
  return [...changed, ...extra].sort();
};

export const writeIndexedDocs = (indexed: IndexedProject): AgentDocsPaths => {
  const root = indexed.bundle.root;
  const expected = expectedFiles(indexed);
  for (const path of listIndexFiles(root).filter((file) => !(file in expected))) rmSync(join(root, path));
  const written: string[] = [];
  for (const [path, text] of Object.entries(expected)) {
    const target = join(root, path);
    if (readIfExists(target) === text) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text, 'utf8');
    written.push(path);
  }
  return { index: join(root, INDEX_DOC_FILE), format: join(root, FORMAT_DOC_FILE), files: written };
};

export const writeAgentDocsFor = (bundle: Bundle) => writeIndexedDocs(indexProject(bundle));

export const writeAgentDocs = (dir: string) => writeAgentDocsFor(loadProject(dir));
