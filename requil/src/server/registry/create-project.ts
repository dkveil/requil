import fs from 'node:fs';
import path from 'node:path';
import type { CreateProjectInput } from '../../core/model/api.types';
import { listRegistryProjects, type RegistryProject } from './list-projects';
import { appendRegistryEntry } from './registry-file';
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
  registryPath: string | null;
  toolRoot: string;
};

export const createProjectAt = ({ targetDir, id, name, source, registryPath, toolRoot }: CreateProjectAtParams): CreateProjectResult => {
  const invalid = validateProjectIdentity(id, name);
  if (invalid) return failure(400, invalid);
  const trimmedName = name.trim();
  if (registryPath && listRegistryProjects(registryPath).some((project) => project.id === id)) return failure(409, `project "${id}" is already in the registry`);
  const dir = path.resolve(targetDir);
  if (fs.existsSync(dir)) return failure(409, `directory ${dir} already exists`);
  const sources = resolveScaffoldSources(toolRoot, source);
  if (typeof sources === 'string') return failure(404, sources);
  const entryPath = registryPath ? registryEntryPath(registryPath, dir) : path.basename(dir);
  scaffoldProject({
    targetDir: dir,
    id,
    name: trimmedName,
    sources,
    afterCopy: () => {
      if (registryPath) appendRegistryEntry(registryPath, entryPath);
    },
  });
  return { project: { id, name: trimmedName, path: entryPath, dir }, error: null };
};

type CreateProjectParams = { input: CreateProjectInput; registryPath: string; toolRoot: string };

const resolveInputSource = (input: CreateProjectInput, registryPath: string): ScaffoldSource | string => {
  if (input.mode === 'empty') return { template: EMPTY_TEMPLATE_ID };
  if (input.mode === 'template') return { template: input.source ?? '' };
  const project = listRegistryProjects(registryPath).find((candidate) => candidate.id === input.source);
  return project ? { copyDir: project.dir } : `there is no project "${input.source ?? ''}"`;
};

export const createProject = ({ input, registryPath, toolRoot }: CreateProjectParams): CreateProjectResult => {
  const invalid = validateProjectIdentity(input.id, input.name);
  if (invalid) return failure(400, invalid);
  const source = resolveInputSource(input, registryPath);
  if (typeof source === 'string') return failure(404, source);
  const targetDir = path.resolve(path.dirname(registryPath), input.id);
  return createProjectAt({ targetDir, id: input.id, name: input.name, source, registryPath, toolRoot });
};
