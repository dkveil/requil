import type { IndexEntry } from './index-entries';

export type SpotState = 'active' | 'in' | 'out';

export type HiddenState = 'self' | 'inherited';

export type EntryLayers = { spot: SpotState | null; hidden: HiddenState | null };

export const entryLayers = (entry: IndexEntry, spotlight: string, hidden: ReadonlySet<string>): EntryLayers => {
  const spot = !spotlight ? null : entry.id === spotlight ? 'active' : entry.ancestors.includes(spotlight) ? 'in' : 'out';
  const isInherited = entry.ancestors.some((id) => hidden.has(id));
  return { spot, hidden: isInherited ? 'inherited' : hidden.has(entry.id) ? 'self' : null };
};
