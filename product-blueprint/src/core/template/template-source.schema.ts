import { z } from '@shared/lib/zod-setup';

export const TemplateSourceSchema = z.union([z.string(), z.array(z.string()).min(1)]);
