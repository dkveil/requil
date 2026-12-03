import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export const LOCAL_FIXTURES_ENV = 'REQUIL_LOCAL_FIXTURES';

export const PARITY_DIR = HERE;
export const TOOL_ROOT = resolve(HERE, '../..');
export const BUNDLE_ROOT = resolve(TOOL_ROOT, '..');
export const LOCAL_ROOT = process.env[LOCAL_FIXTURES_ENV] ? resolve(process.env[LOCAL_FIXTURES_ENV]) : BUNDLE_ROOT;
export const REFERENCE_HTML = join(LOCAL_ROOT, 'reference/reference-project/db-playground.html');
export const REFERENCE_URL = pathToFileURL(REFERENCE_HTML).href;
export const PROJECTS_DIR = join(LOCAL_ROOT, 'projects');
export const EXAMPLES_DIR = join(BUNDLE_ROOT, 'examples');
export const TEMPLATES_DIR = join(BUNDLE_ROOT, 'templates');
export const OUT_DIR = join(HERE, 'out');
export const REFERENCE_SNAPSHOT_DIR = join(OUT_DIR, 'reference');
export const PARITY_DOCS_DIR = join(BUNDLE_ROOT, 'docs/parity');
export const VIEWPORT = { width: 1700, height: 1000 };

export const localProjectDir = (id) => join(PROJECTS_DIR, id);

const displayPath = (path) => {
  const inside = relative(LOCAL_ROOT, path);
  return inside && !inside.startsWith('..') && !isAbsolute(inside) ? inside.split('\\').join('/') : path;
};

export const skipWithoutLocalFixtures = (paths) => {
  const missing = paths.find((path) => !existsSync(path));
  if (!missing) return false;
  console.log(`SKIPPED: local fixture ${displayPath(missing)} is not present`);
  return true;
};
