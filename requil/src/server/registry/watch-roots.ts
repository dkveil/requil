import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { PROJECT_FILE } from '../../core/bundle/bundle-paths';
import { z } from '../../shared/lib/zod-setup';
import { listRegistryProjects } from './list-projects';
import type { RegistryLocation } from './registry-location';

export type WatchedProject = { id: string; dirs: string[] };

const ProjectUsesSchema = z.looseObject({
  uses: z.array(z.looseObject({ path: z.string().min(1) })).nullish(),
});

export const readUsedProjectDirs = (dir: string): string[] => {
  const file = path.join(dir, PROJECT_FILE);
  if (!fs.existsSync(file)) return [];
  try {
    const parsed = ProjectUsesSchema.safeParse(parse(fs.readFileSync(file, 'utf8')) ?? {});
    if (!parsed.success) return [];
    return (parsed.data.uses ?? []).map((use) => path.resolve(dir, use.path));
  } catch (error) {
    return [];
  }
};

export const listWatchedProjects = (registry: RegistryLocation): WatchedProject[] =>
  listRegistryProjects(registry).map((project) => ({ id: project.id, dirs: [project.dir, ...readUsedProjectDirs(project.dir)] }));

export const listWatchRoots = (registry: RegistryLocation): string[] => {
  try {
    return [...new Set(listWatchedProjects(registry).flatMap((project) => project.dirs))];
  } catch (error) {
    return [];
  }
};
