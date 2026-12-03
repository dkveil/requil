import type { Bundle } from '@core/model';

import type { IndexSettings } from './index.types';

export const DEFAULT_INDEX_SETTINGS: IndexSettings = { mentions: null };

export const resolveIndexSettings = (bundle: Bundle): IndexSettings => {
  const mentions = bundle.project.index?.mentions;
  return mentions ? { mentions: { kinds: mentions.kinds, compoundOnly: !!mentions.compoundOnly } } : DEFAULT_INDEX_SETTINGS;
};
