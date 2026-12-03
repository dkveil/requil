import fs from 'node:fs';
import path from 'node:path';
import type { TemplateEntry } from '../../core/model/api.types';
import { readProjectManifest } from './project-manifest';
import { resolveTemplatesRoot } from './registry-location';

export const resolveTemplateDir = (toolRoot: string, templateId: string) => path.join(resolveTemplatesRoot(toolRoot), templateId);

export const listTemplates = (toolRoot: string): TemplateEntry[] => {
  const root = resolveTemplatesRoot(toolRoot);
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .flatMap((id) => {
      const manifest = readProjectManifest(path.join(root, id));
      if (!manifest) return [];
      return [manifest.description ? { id, name: manifest.name, description: manifest.description } : { id, name: manifest.name }];
    });
};
