import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';

const GENERATED_ROOT_FILES = ['INDEX.md', 'FORMAT.md'];
const GENERATED_DIR = 'index';

export const copyProjects = (projectsRoot: string, names: string[]) => {
  const root = mkdtempSync(join(tmpdir(), 'blueprint-index-'));
  for (const name of names) cpSync(join(projectsRoot, name), join(root, name), { recursive: true });
  return { dirOf: (name: string) => join(root, name), remove: () => rmSync(root, { recursive: true, force: true }) };
};

const walk = (root: string, dir: string, files: Record<string, string>) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(root, path, files);
    else files[relative(root, path).split(sep).join('/')] = readFileSync(path, 'utf8');
  }
};

export const readGenerated = (dir: string) => {
  const files: Record<string, string> = {};
  for (const name of GENERATED_ROOT_FILES) files[name] = readFileSync(join(dir, name), 'utf8');
  walk(dir, join(dir, GENERATED_DIR), files);
  return files;
};
