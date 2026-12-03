import fs from 'node:fs';
import path from 'node:path';
import type { TemplateEntry } from '../../core/model/api.types';
import { readProjectManifest } from './project-manifest';
import { resolveTemplatesRoot } from './registry-location';
import { readTemplateManifest } from './template-manifest';

export const resolveTemplateDir = (toolRoot: string, templateId: string) => path.join(resolveTemplatesRoot(toolRoot), templateId);

const readTemplateEntry = (dir: string, id: string): TemplateEntry | null => {
  const project = readProjectManifest(dir);
  if (!project) return null;
  const template = readTemplateManifest(dir);
  const { name, description } = template ?? project;
  return description ? { id, name, description } : { id, name };
};

export const listTemplates = (toolRoot: string): TemplateEntry[] => {
  const root = resolveTemplatesRoot(toolRoot);
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .flatMap((id) => readTemplateEntry(path.join(root, id), id) ?? []);
};
