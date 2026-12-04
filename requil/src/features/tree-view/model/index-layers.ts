import type { IndexEntry } from './index-entries';

export type SpotState = 'active' | 'in' | 'exit' | 'out';

export type HiddenState = 'self' | 'inherited';

export type EntryLayers = { spot: SpotState | null; hidden: HiddenState | null };

export type FocusBounds = { boundaries: ReadonlySet<string>; exits: ReadonlySet<string> };

const NO_IDS: ReadonlySet<string> = new Set();

export const NO_BOUNDS: FocusBounds = { boundaries: NO_IDS, exits: NO_IDS };

const spotState = (entry: IndexEntry, spotlight: string, { boundaries, exits }: FocusBounds): SpotState | null => {
  if (!spotlight) return null;
  if (entry.id === spotlight) return 'active';
  const start = entry.ancestors.indexOf(spotlight);
  const isBeyond = start < 0 || entry.ancestors.slice(start + 1).some((id) => boundaries.has(id));
  if (!isBeyond) return boundaries.has(entry.id) ? 'exit' : 'in';
  return exits.has(entry.id) ? 'exit' : 'out';
};

export const entryLayers = (entry: IndexEntry, spotlight: string, hidden: ReadonlySet<string>, bounds: FocusBounds = NO_BOUNDS): EntryLayers => {
  const isInherited = entry.ancestors.some((id) => hidden.has(id));
  return { spot: spotState(entry, spotlight, bounds), hidden: isInherited ? 'inherited' : hidden.has(entry.id) ? 'self' : null };
};
