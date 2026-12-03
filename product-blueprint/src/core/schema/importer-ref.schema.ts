import { z } from '@shared/lib/zod-setup';

export const ImporterRefSchema = z.object({
  plugin: z.string().min(1),
  id: z.string().min(1),
  sourceRoot: z.string().min(1),
  options: z.record(z.string(), z.unknown()).optional(),
});
