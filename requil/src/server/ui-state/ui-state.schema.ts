import { z } from '@shared/lib/zod-setup';

const PositionSchema = z.object({ x: z.number(), y: z.number() });

export const UiStateFileSchema = z.looseObject({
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
});

export const LayoutFileSchema = z.record(z.string(), z.object({ positions: z.record(z.string(), PositionSchema) }));
