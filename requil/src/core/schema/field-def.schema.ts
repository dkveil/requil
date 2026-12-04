import type { FieldDef } from '@core/model';
import { z } from '@shared/lib/zod-setup';

const FIELD_BASE = { required: z.boolean().optional(), description: z.string().optional(), export: z.boolean().optional() };

const EnumValueSchema = z.object({ value: z.string(), label: z.string().optional() });

export const FieldDefSchema: z.ZodType<FieldDef> = z.lazy(() =>
  z.discriminatedUnion('type', [
    z.object({ ...FIELD_BASE, type: z.enum(['string', 'text', 'number', 'boolean', 'url', 'any']) }),
    z.object({ ...FIELD_BASE, type: z.literal('enum'), values: z.array(EnumValueSchema).min(1) }),
    z.object({
      ...FIELD_BASE,
      type: z.literal('ref'),
      kind: z.string().optional(),
      kinds: z.array(z.string()).optional(),
      item: z.string().optional(),
      by: z.string().min(1).optional(),
      also: z.array(z.string()).optional(),
      separator: z.string().min(1).optional(),
      loose: z.boolean().optional(),
      parent: z.boolean().optional(),
    }),
    z.object({ ...FIELD_BASE, type: z.literal('list'), of: FieldDefSchema }),
    z.object({
      ...FIELD_BASE,
      type: z.literal('object'),
      fields: z.record(z.string(), FieldDefSchema),
      open: z.boolean().optional(),
    }),
    z.object({
      ...FIELD_BASE,
      type: z.literal('map'),
      of: FieldDefSchema,
      keys: z.object({ kind: z.string() }).optional(),
    }),
    z.object({ ...FIELD_BASE, type: z.literal('children'), kind: z.string() }),
    z.object({ ...FIELD_BASE, type: z.literal('embed'), kind: z.string() }),
  ]),
);
