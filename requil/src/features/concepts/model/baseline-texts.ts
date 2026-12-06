import type { BuiltState } from '@core/concepts';
import { fillLabel, type MapPanelLabels } from '@core/views';

export type BaselineTexts = { count: string; title: string; isDisabled: boolean };

export const baselineTexts = (isBaselineOnly: boolean, { tracks, built }: BuiltState, labels: MapPanelLabels): BaselineTexts => {
  if (!tracks) return { count: '', title: isBaselineOnly ? labels.showAllHint : labels.onlyHint, isDisabled: false };
  const count = built ? fillLabel(labels.builtCount, { count: built }) : labels.nothingBuilt;
  if (isBaselineOnly) return { count, title: labels.showAllHint, isDisabled: false };
  if (!built) return { count, title: labels.nothingBuiltHint, isDisabled: true };
  return { count, title: labels.onlyBuiltHint, isDisabled: false };
};
