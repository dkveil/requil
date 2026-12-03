import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'yaml';
import {
  CARDS_DIR,
  DETAILS_FILE,
  ENTITIES_DIR,
  EXPORTS_DIR,
  FORMAT_FILE,
  INDEX_FILE,
  KINDS_DIR,
  PLUGINS_DIR,
  PROJECT_FILE,
  SWITCHES_FILE,
  UI_DIR,
  VIEWS_DIR,
} from '../../core/bundle/bundle-paths';
import { resolveTemplateDir } from './list-templates';
import { registryWriteFile, type RegistryLocation } from './registry-location';
import { TEMPLATE_MANIFEST_FILE } from './template-manifest';

export const PROJECT_ID_PATTERN = /^[a-z0-9][a-z0-9_-]{0,63}$/;
export const EMPTY_TEMPLATE_ID = 'empty';
export const AGENT_INSTRUCTION_FILES = ['AGENTS.md', 'CLAUDE.md'];
const PROJECT_GITIGNORE_FILE = '.gitignore';

const COPIED_PROJECT_ENTRIES = [PROJECT_FILE, KINDS_DIR, VIEWS_DIR, CARDS_DIR, SWITCHES_FILE, DETAILS_FILE, EXPORTS_DIR, PLUGINS_DIR];
const GENERATED_INDEX_DIR = 'index';
const TEMPLATE_ONLY_ENTRIES = [TEMPLATE_MANIFEST_FILE, 'README.md', 'preview.png'];
const TEMPLATE_SKIPPED_ENTRIES = new Set([ENTITIES_DIR, UI_DIR, INDEX_FILE, FORMAT_FILE, GENERATED_INDEX_DIR, ...TEMPLATE_ONLY_ENTRIES]);
const PROJECT_SUPPORT_FILES = [...AGENT_INSTRUCTION_FILES, PROJECT_GITIGNORE_FILE];

export type CopySource = { dir: string; entries: string[] };

export type ScaffoldSource = { template: string } | { copyDir: string };

export const resolveTemplateSource = (toolRoot: string, templateId: string): CopySource | string => {
  if (!PROJECT_ID_PATTERN.test(templateId)) return `invalid template "${templateId}"`;
  const dir = resolveTemplateDir(toolRoot, templateId);
  if (!fs.existsSync(path.join(dir, PROJECT_FILE))) return `there is no template "${templateId}"`;
  return { dir, entries: fs.readdirSync(dir).filter((entry) => !TEMPLATE_SKIPPED_ENTRIES.has(entry)) };
};

const resolveProjectCopySources = (toolRoot: string, projectDir: string): CopySource[] | string => {
  if (!fs.existsSync(path.join(projectDir, PROJECT_FILE))) return `there is no project in ${projectDir}`;
  const instructions = resolveTemplateSource(toolRoot, EMPTY_TEMPLATE_ID);
  const instructionSources = typeof instructions === 'string' ? [] : [{ dir: instructions.dir, entries: PROJECT_SUPPORT_FILES }];
  return [{ dir: projectDir, entries: COPIED_PROJECT_ENTRIES }, ...instructionSources];
};

export const resolveScaffoldSources = (toolRoot: string, source: ScaffoldSource): CopySource[] | string => {
  if ('copyDir' in source) return resolveProjectCopySources(toolRoot, source.copyDir);
  const template = resolveTemplateSource(toolRoot, source.template);
  return typeof template === 'string' ? template : [template];
};

const copyEntries = (sources: CopySource[], targetDir: string) => {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const source of sources) {
    for (const entry of source.entries) {
      const from = path.join(source.dir, entry);
      if (fs.existsSync(from)) fs.cpSync(from, path.join(targetDir, entry), { recursive: true });
    }
  }
};

const rewriteManifest = (targetDir: string, id: string, name: string) => {
  const file = path.join(targetDir, PROJECT_FILE);
  const document = parseDocument(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}');
  document.set('id', id);
  document.set('name', name);
  document.delete('description');
  fs.writeFileSync(file, document.toString({ flowCollectionPadding: false }));
};

export type ScaffoldParams = { targetDir: string; id: string; name: string; sources: CopySource[]; afterCopy?: () => void };

export const scaffoldProject = ({ targetDir, id, name, sources, afterCopy }: ScaffoldParams) => {
  try {
    copyEntries(sources, targetDir);
    rewriteManifest(targetDir, id, name);
    afterCopy?.();
  } catch (error) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    throw error;
  }
};

export const validateProjectIdentity = (id: string, name: string): string | null => {
  if (!PROJECT_ID_PATTERN.test(id)) return 'id: lowercase letters, digits, "-" and "_", up to 64 chars';
  if (!name.trim()) return 'name: a name is required';
  return null;
};

export const registryEntryPath = (registry: RegistryLocation, targetDir: string) =>
  path.relative(path.dirname(registryWriteFile(registry)), targetDir).split(path.sep).join('/') || '.';
