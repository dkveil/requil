import { z } from '@shared/lib/zod-setup';

export const FindingSchema = z.object({
  level: z.enum(['error', 'warning']),
  code: z.string().min(1),
  message: z.string().min(1),
  file: z.string().optional(),
  kind: z.string().optional(),
  id: z.string().optional(),
  path: z.string().optional(),
});
