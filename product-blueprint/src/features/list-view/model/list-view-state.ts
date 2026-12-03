import { z } from '@shared/lib/zod-setup';

const ListViewStateSchema = z.object({
  kind: z.string().catch(''),
  state: z.string().catch(''),
  text: z.string().catch(''),
  filters: z.record(z.string(), z.string()).catch({}),
  sort: z.object({ column: z.number().int().min(0), dir: z.enum(['asc', 'desc']) }).nullable().catch(null),
  selected: z.string().catch(''),
});

export type ListViewState = z.infer<typeof ListViewStateSchema>;

export const EMPTY_LIST_VIEW_STATE: ListViewState = { kind: '', state: '', text: '', filters: {}, sort: null, selected: '' };

export const parseListViewState = (saved: Record<string, unknown>): ListViewState => {
  const parsed = ListViewStateSchema.safeParse({ ...EMPTY_LIST_VIEW_STATE, ...saved });
  return parsed.success ? parsed.data : EMPTY_LIST_VIEW_STATE;
};
