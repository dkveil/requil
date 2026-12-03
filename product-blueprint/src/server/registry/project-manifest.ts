import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { PROJECT_FILE } from '../../core/bundle/bundle-paths';
import { z } from '../../shared/lib/zod-setup';

const ProjectManifestSchema = z.looseObject({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().nullish(),
});

export type ProjectManifest = { id: string; name: string; description?: string };

export const readProjectManifest = (dir: string): ProjectManifest | null => {
  const file = path.join(dir, PROJECT_FILE);
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = ProjectManifestSchema.safeParse(parse(fs.readFileSync(file, 'utf8')) ?? {});
    if (!parsed.success) return null;
    const { id, name, description } = parsed.data;
    return description ? { id, name, description } : { id, name };
  } catch (error) {
    return null;
  }
};
