import type { KindDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';
import { FieldDefSchema } from './field-def.schema';

const SectionDefSchema = z.object({
  field: z.string().min(1),
  heading: z.string().min(1),
  type: z.enum(['list', 'text']),
});

export const KindDefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  plural: z.string().optional(),
  description: z.string().optional(),
  idField: z.union([z.string().min(1), z.literal(false)]).default('id'),
  idFrom: z.string().optional(),
  summary: z.union([z.string(), z.array(z.string()).min(1)]).optional(),
  fields: z.record(z.string(), FieldDefSchema).default({}),
  sections: z.array(SectionDefSchema).optional(),
  body: z.string().min(1).optional(),
  open: z.boolean().optional(),
});

export const readIdTemplate = (kind: KindDef): string | undefined => kind.idFrom;
