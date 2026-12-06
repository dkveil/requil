import type { Bundle } from '@core/model';
import { z } from '@shared/lib/zod-setup';

export const RegistryEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  path: z.string(),
});

const TemplateEntrySchema = z.object({ id: z.string(), name: z.string(), description: z.string().optional() });

export const RegistryPayloadSchema = z.object({
  projects: z.array(RegistryEntrySchema),
  templates: z.array(TemplateEntrySchema),
});

const isBundleLike = (value: unknown) =>
  typeof value === 'object' && value !== null && 'project' in value && 'kinds' in value && 'entities' in value && 'views' in value;

const PositionSchema = z.object({ x: z.number(), y: z.number() });

export const ProjectPayloadSchema = z.object({
  bundle: z.custom<Bundle>(isBundleLike, { message: 'incomplete project bundle' }),
  ui: z.looseObject({
    switches: z.record(z.string(), z.boolean()).optional(),
    defaultsRev: z.number().optional(),
    activeView: z.string().optional(),
    panelOpen: z.boolean().optional(),
    openGroups: z.array(z.string()).optional(),
    conceptsOff: z.array(z.string()).optional(),
    conceptStages: z.record(z.string(), z.string()).optional(),
    currentOnly: z.boolean().optional(),
    foldedStages: z.array(z.string()).optional(),
    litStages: z.array(z.string()).optional(),
    views: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
    panels: z.record(z.string(), PositionSchema).optional(),
  }),
  layout: z.record(z.string(), z.object({ positions: z.record(z.string(), PositionSchema) })),
  plugins: z.array(z.object({ id: z.string(), url: z.string() })),
});

export const CreatedProjectSchema = z.object({ project: RegistryEntrySchema });

export const CreatedViewSchema = z.object({ id: z.string() });

export const CreatedConceptSchema = z.object({ id: z.string() });

export const CreatedTreeStepSchema = z.object({ kind: z.string(), id: z.string(), written: z.array(z.string()) });

export const PlannedAreaSchema = z.object({ conceptId: z.string().nullable(), stageId: z.string().nullable(), plannedBy: z.string().nullable(), written: z.array(z.string()) });

export const CreatedAreaConceptSchema = z.object({ id: z.string(), switchId: z.string(), stageId: z.string().nullable() });

export const CreatedEntitySchema = z.object({ kind: z.string(), id: z.string() });

export const ConceptBriefSchema = z.object({ text: z.string() });

export const ApiErrorSchema = z.object({ error: z.string() });
