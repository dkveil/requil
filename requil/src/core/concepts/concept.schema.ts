import { CONCEPT_STATUSES } from '@core/model';
import { z } from '@shared/lib/zod-setup';

export const ConceptStageSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  features: z.array(z.string()).default([]),
  summary: z.string().optional(),
  notes: z.string().optional(),
});

export const ConceptFileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  status: z.enum(CONCEPT_STATUSES).default('draft'),
  color: z.string().optional(),
  group: z.string().optional(),
  summary: z.string().optional(),
  order: z.number().optional(),
  features: z.array(z.string()).default([]),
  stages: z.array(ConceptStageSchema).optional(),
});
