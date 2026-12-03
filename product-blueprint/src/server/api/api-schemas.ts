import { z } from '@shared/lib/zod-setup';

export const CreateProjectInputSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(['empty', 'template', 'copy']),
  source: z.string().optional(),
});

export const EntityPatchSchema = z.object({
  set: z.record(z.string(), z.unknown()).optional(),
  unset: z.array(z.string()).optional(),
  sections: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.null()])).optional(),
});

export const EntityDataSchema = z.record(z.string(), z.unknown());
