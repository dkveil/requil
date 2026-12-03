import fs from 'node:fs';
import path from 'node:path';
import type { CreateProjectInput } from '../../core/model/api.types';
import { listRegistryProjects, type RegistryProject } from './list-projects';
import { appendRegistryEntry } from './registry-file';
import { registryWorkspaceDir, type RegistryLocation } from './registry-location';
import {
  EMPTY_TEMPLATE_ID,
  registryEntryPath,
  resolveScaffoldSources,
  scaffoldProject,
  validateProjectIdentity,
  type ScaffoldSource,
} from './scaffold-project';

export type CreateProjectResult =
  | { project: RegistryProject; error: null }
  | { project: null; error: string; status: 400 | 404 | 409 };

const failure = (status: 400 | 404 | 409, error: string): CreateProjectResult => ({ project: null, error, status });

export type CreateProjectAtParams = {
  targetDir: string;
  id: string;
  name: string;
  source: ScaffoldSource;
  registry: RegistryLocation | null;
  toolRoot: string;
};

export const createProjectAt = ({ targetDir, id, name, source, registry, toolRoot }: CreateProjectAtParams): CreateProjectResult => {
  const invalid = validateProjectIdentity(id, name);
  if (invalid) return failure(400, invalid);
  const trimmedName = name.trim();
  if (registry && listRegistryProjects(registry).some((project) => project.id === id)) return failure(409, `project "${id}" is already in the registry`);
  const dir = path.resolve(targetDir);
  if (fs.existsSync(dir)) return failure(409, `directory ${dir} already exists`);
  const sources = resolveScaffoldSources(toolRoot, source);
  if (typeof sources === 'string') return failure(404, sources);
  const entryPath = registry ? registryEntryPath(registry, dir) : path.basename(dir);
  scaffoldProject({
    targetDir: dir,
    id,
    name: trimmedName,
    sources,
    afterCopy: () => {
      if (registry) appendRegistryEntry(registry, entryPath);
    },
  });
  return { project: { id, name: trimmedName, path: entryPath, dir }, error: null };
};

type CreateProjectParams = { input: CreateProjectInput; registry: RegistryLocation; toolRoot: string };

const resolveInputSource = (input: CreateProjectInput, registry: RegistryLocation): ScaffoldSource | string => {
  if (input.mode === 'empty') return { template: EMPTY_TEMPLATE_ID };
  if (input.mode === 'template') return { template: input.source ?? '' };
  const project = listRegistryProjects(registry).find((candidate) => candidate.id === input.source);
  return project ? { copyDir: project.dir } : `there is no project "${input.source ?? ''}"`;
};

export const createProject = ({ input, registry, toolRoot }: CreateProjectParams): CreateProjectResult => {
  const invalid = validateProjectIdentity(input.id, input.name);
  if (invalid) return failure(400, invalid);
  const source = resolveInputSource(input, registry);
  if (typeof source === 'string') return failure(404, source);
  const targetDir = path.resolve(registryWorkspaceDir(registry), input.id);
  return createProjectAt({ targetDir, id: input.id, name: input.name, source, registry, toolRoot });
};
