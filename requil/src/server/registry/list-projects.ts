import path from 'node:path';
import type { RegistryEntry } from '../../core/model/api.types';
import { readProjectManifest } from './project-manifest';
import { readRegistryFile } from './registry-file';

export type RegistryProject = RegistryEntry & { dir: string };

const MISSING_MANIFEST_DESCRIPTION = 'Brak poprawnego project.yaml';

export const listRegistryProjects = (registryPath: string): RegistryProject[] => {
  const seen = new Set<string>();
  const projects: RegistryProject[] = [];
  for (const entry of readRegistryFile(registryPath)) {
    const manifest = readProjectManifest(entry.dir);
    const fallbackId = path.basename(entry.dir);
    const project: RegistryProject = manifest
      ? { ...manifest, path: entry.path, dir: entry.dir }
      : { id: fallbackId, name: fallbackId, description: MISSING_MANIFEST_DESCRIPTION, path: entry.path, dir: entry.dir };
    if (seen.has(project.id)) continue;
    seen.add(project.id);
    projects.push(project);
  }
  return projects;
};

export const toRegistryEntry = ({ dir: _dir, ...entry }: RegistryProject): RegistryEntry => entry;
