import { CONCEPT_STATUSES, STARTER_VIEW_TYPES } from '@core/model';
import { z } from '@shared/lib/zod-setup';

export const CreateProjectInputSchema = z.object({
  id: z.string(),
  name: z.string(),
  mode: z.enum(['empty', 'template', 'copy']),
  source: z.string().optional(),
});

export const PackInstallInputSchema = z.object({
  pack: z.string().min(1),
  samples: z.boolean().optional(),
  skipExisting: z.boolean().optional(),
  dryRun: z.boolean().optional(),
});

export const CreateFromRepositoryInputSchema = z.object({ mode: z.literal('repository'), url: z.string() });

export const RepoCommitInputSchema = z.object({ message: z.string() });

export const EntityPatchSchema = z.object({
  set: z.record(z.string(), z.unknown()).optional(),
  unset: z.array(z.string()).optional(),
  sections: z.record(z.string(), z.union([z.string(), z.array(z.string()), z.null()])).optional(),
});

export const EntityDataSchema = z.record(z.string(), z.unknown());

export const CreateViewInputSchema = z.object({
  type: z.enum(STARTER_VIEW_TYPES),
  name: z.string(),
  kinds: z.array(z.string()).optional(),
  source: z.object({ kind: z.string(), id: z.string() }).optional(),
  tabGroup: z.string().optional(),
});

export const ViewPatchSchema = z.object({ name: z.string().optional(), tabGroup: z.string().nullable().optional() });

export const TabGroupChangeSchema = z.object({ tabGroup: z.string(), to: z.string().nullable() });

export const ViewOrderSchema = z.object({ order: z.array(z.string()) });

export const CreateConceptInputSchema = z.object({
  name: z.string(),
  features: z.array(z.string()),
  color: z.string().optional(),
  group: z.string().optional(),
  summary: z.string().optional(),
});

const ConceptStageInputSchema = z.object({
  id: z.string(),
  name: z.string(),
  features: z.array(z.string()),
  summary: z.string().optional(),
  notes: z.string().optional(),
});

export const ConceptPatchSchema = z.object({
  name: z.string().optional(),
  status: z.enum(CONCEPT_STATUSES).optional(),
  color: z.string().optional(),
  group: z.string().optional(),
  summary: z.string().optional(),
  features: z.array(z.string()).optional(),
  stages: z.array(ConceptStageInputSchema).optional(),
});

export const NewEntityBodySchema = z.object({ id: z.string().optional(), data: EntityDataSchema.default({}) });

const AreaNodeInputSchema = z.object({ kind: z.string(), id: z.string(), when: z.string().optional() });

export const CreateAreaConceptInputSchema = z.object({
  name: z.string(),
  entry: AreaNodeInputSchema,
  members: z.array(AreaNodeInputSchema),
  fields: EntityDataSchema.optional(),
  concept: z.string().optional(),
  conceptName: z.string().optional(),
  stage: z.string().optional(),
  newStage: z.string().optional(),
});

export const CreateTreeStepInputSchema = z.object({
  kind: z.string(),
  id: z.string().optional(),
  data: EntityDataSchema.default({}),
  parent: z.object({ kind: z.string(), id: z.string(), field: z.string(), after: z.string().optional() }).optional(),
  orderAfter: z.string().optional(),
  targetAnchor: z.object({ kind: z.string(), id: z.string(), field: z.string(), value: z.string().min(1) }).optional(),
});

export const PlanAreaInputSchema = z.object({
  entry: z.object({ kind: z.string(), id: z.string() }),
  name: z.string().optional(),
  concept: z.string().optional(),
  conceptName: z.string().optional(),
  stage: z.string().optional(),
  newStage: z.string().optional(),
  remove: z.boolean().optional(),
  temporary: z.union([z.literal(true), z.string().min(1), z.null()]).optional(),
});
