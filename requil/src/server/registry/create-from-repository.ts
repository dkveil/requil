import fs from 'node:fs';
import { cloneProjects } from '../git/clone-projects';
import { listRegistryProjects, type RegistryProject } from './list-projects';
import { readProjectManifest } from './project-manifest';
import { appendRegistryEntry } from './registry-file';
import { registryWorkspaceDir, type RegistryLocation } from './registry-location';
import { registryEntryPath } from './scaffold-project';

export type CreateFromRepositoryResult =
  | { projects: RegistryProject[]; errors: string[]; error: null }
  | { projects: null; errors: string[]; error: string; status: 400 | 409 | 502 };

type CreateFromRepositoryParams = { url: string; registry: RegistryLocation };

const registerFound = (registry: RegistryLocation, dirs: string[]) => {
  const taken = new Set(listRegistryProjects(registry).map((project) => project.id));
  const projects: RegistryProject[] = [];
  const errors: string[] = [];
  for (const dir of dirs) {
    const entryPath = registryEntryPath(registry, dir);
    const manifest = readProjectManifest(dir);
    if (!manifest) {
      errors.push(`${entryPath}: project.yaml has no valid id and name`);
      continue;
    }
    if (taken.has(manifest.id)) {
      errors.push(`${entryPath}: project "${manifest.id}" is already in the registry`);
      continue;
    }
    appendRegistryEntry(registry, entryPath);
    taken.add(manifest.id);
    projects.push({ ...manifest, path: entryPath, dir });
  }
  return { projects, errors };
};

export const createFromRepository = async ({ url, registry }: CreateFromRepositoryParams): Promise<CreateFromRepositoryResult> => {
  const cloned = await cloneProjects(url, registryWorkspaceDir(registry));
  if (cloned.error != null) return { projects: null, errors: [], error: cloned.error, status: cloned.code };
  const { projects, errors } = registerFound(registry, cloned.projectDirs);
  if (projects.length) return { projects, errors, error: null };
  fs.rmSync(cloned.root, { recursive: true, force: true, maxRetries: 3 });
  return { projects: null, errors, error: errors.join('; '), status: 409 };
};
