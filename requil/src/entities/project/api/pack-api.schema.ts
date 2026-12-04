import { PACK_ITEM_TYPES } from '@core/model';
import { FindingSchema } from '@core/schema';
import { z } from '@shared/lib/zod-setup';

const IdListSchema = z.array(z.string());

const PackEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  version: z.string(),
  tags: IdListSchema,
  contents: z.object({
    kinds: IdListSchema,
    cards: IdListSchema,
    views: IdListSchema,
    details: z.boolean(),
    plugins: IdListSchema,
    sample_entities: z.number(),
  }),
  requires: z.object({ kinds: IdListSchema }),
  includes: IdListSchema,
});

export const PackListSchema = z.object({ packs: z.array(PackEntrySchema) });

const PackItemSchema = z.object({ type: z.enum(PACK_ITEM_TYPES), id: z.string() });

const PackPlanSchema = z.object({
  pack: z.object({ id: z.string(), version: z.string() }),
  project: z.string(),
  ready: z.boolean(),
  refusal: z.string().nullable(),
  missing: IdListSchema,
  conflicts: z.array(PackItemSchema),
  skipped: z.array(PackItemSchema),
  added: z.array(PackItemSchema),
  files: IdListSchema,
  includes: z.array(z.object({ id: z.string(), version: z.string(), installed: z.boolean() })),
  tabGroups: z.array(z.object({ name: z.string(), views: IdListSchema })),
});

export const PackInstallResponseSchema = z.object({
  plan: PackPlanSchema,
  result: z.object({ files: IdListSchema, views: IdListSchema, findings: z.array(FindingSchema) }).nullable(),
});
