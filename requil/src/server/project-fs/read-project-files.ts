import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { INDEX_DIR } from '@core/agent-docs';
import { FORMAT_FILE, INDEX_FILE, PLUGINS_DIR, REPOS_LOCAL_FILE, UI_DIR } from '@core/bundle';
import type { ProjectFiles } from '@core/model';

const SKIPPED_DIRS = new Set([UI_DIR, PLUGINS_DIR, INDEX_DIR, 'node_modules']);
const AGENT_INSTRUCTION_FILES = ['AGENTS.md', 'CLAUDE.md'];
const SKIPPED_ROOT_FILES = new Set([INDEX_FILE, FORMAT_FILE, REPOS_LOCAL_FILE, ...AGENT_INSTRUCTION_FILES]);
const TEXT_FILE_PATTERN = /\.(ya?ml|md|html)$/;

const walk = (root: string, relative: string, files: ProjectFiles) => {
  for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!relative && SKIPPED_DIRS.has(entry.name)) continue;
      walk(root, path, files);
      continue;
    }
    if (!relative && SKIPPED_ROOT_FILES.has(entry.name)) continue;
    if (TEXT_FILE_PATTERN.test(entry.name)) files[path] = readFileSync(join(root, path), 'utf8');
  }
};

export const readProjectFiles = (dir: string): ProjectFiles => {
  if (!existsSync(dir)) throw new Error(`Project directory is missing: ${dir}`);
  const files: ProjectFiles = {};
  walk(dir, '', files);
  return files;
};
