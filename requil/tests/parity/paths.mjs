import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

export const PARITY_DIR = HERE;
export const TOOL_ROOT = resolve(HERE, '../..');
export const BUNDLE_ROOT = resolve(TOOL_ROOT, '..');
export const REFERENCE_HTML = join(BUNDLE_ROOT, 'reference/reference-project/db-playground.html');
export const REFERENCE_URL = pathToFileURL(REFERENCE_HTML).href;
export const PROJECTS_DIR = join(BUNDLE_ROOT, 'projects');
export const OUT_DIR = join(HERE, 'out');
export const REFERENCE_SNAPSHOT_DIR = join(OUT_DIR, 'reference');
export const PARITY_DOCS_DIR = join(BUNDLE_ROOT, 'docs/parity');
export const VIEWPORT = { width: 1700, height: 1000 };
