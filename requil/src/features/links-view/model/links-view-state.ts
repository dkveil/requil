import { z } from '@shared/lib/zod-setup';
import type { LayoutPositions } from './force-layout';

const PointSchema = z.tuple([z.number(), z.number()]).readonly();

const PositionsSchema = z.record(z.string(), PointSchema);

const LinksViewStateSchema = z.object({
  layout: z.object({ signature: z.string(), positions: PositionsSchema }).nullable().catch(null),
  pins: PositionsSchema.catch({}),
  hidden: z.array(z.string()).catch([]),
  depth: z.enum(['1', '2', 'all']).catch('all'),
  selected: z.string().catch(''),
  search: z.string().catch(''),
  legend: z.boolean().catch(true),
});

export type LinksViewState = z.infer<typeof LinksViewStateSchema>;

export const EMPTY_LINKS_STATE: LinksViewState = { layout: null, pins: {}, hidden: [], depth: 'all', selected: '', search: '', legend: true };

export const parseLinksViewState = (saved: Record<string, unknown> | undefined): LinksViewState => {
  const parsed = LinksViewStateSchema.safeParse({ ...EMPTY_LINKS_STATE, ...saved });
  return parsed.success ? parsed.data : EMPTY_LINKS_STATE;
};

export const placedPositions = (layout: LayoutPositions, pins: LayoutPositions): LayoutPositions => ({ ...layout, ...pins });
