import { z } from '@shared/lib/zod-setup';

import { ImporterRefSchema } from './importer-ref.schema';
import { TrackedRepoSchema } from './tracked-repo.schema';
import { TabGroupSchema } from './view-tab-group.schema';

export const ProjectConfigSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  conditions: z.object({ when: z.string().min(1).optional(), unless: z.string().min(1).optional() }).optional(),
  uses: z.array(z.object({ as: z.string().min(1), path: z.string().min(1) })).optional(),
  plugins: z.array(z.string()).optional(),
  views: z.array(z.string()).optional(),
  index: z.object({ mentions: z.object({ kinds: z.array(z.string()), compoundOnly: z.boolean().optional() }).optional() }).optional(),
  importers: z.array(ImporterRefSchema).optional(),
  repos: z.array(TrackedRepoSchema).optional(),
  packs: z.array(z.object({ id: z.string().min(1), version: z.string().min(1) })).optional(),
});

export const ViewDefSchema = z.looseObject({ id: z.string().min(1), name: z.string().min(1), type: z.string().min(1), tabGroup: TabGroupSchema.optional() });

export const OrderSchema = z.array(z.union([z.string(), z.number()]).transform(String));
