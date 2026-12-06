import type { BuiltState } from '@core/concepts';

export type BaselineTexts = { count: string; title: string; isDisabled: boolean };

const ONLY_TITLE = 'Show only the current state and hide every concept';
const BUILT_ONLY_TITLE = 'Show only what is built, the state of the main branch, and hide every concept';
const ALL_TITLE = 'Show the concepts again';
const NOTHING_BUILT_TITLE = 'Nothing is built yet, so there is no current state to show. After a merge, ask your agent to map the code: the parts it finds get state: built with evidence.';
const NOTHING_BUILT_COUNT = 'nothing built yet';

export const baselineTexts = (isBaselineOnly: boolean, { tracks, built }: BuiltState): BaselineTexts => {
  if (!tracks) return { count: '', title: isBaselineOnly ? ALL_TITLE : ONLY_TITLE, isDisabled: false };
  if (isBaselineOnly) return { count: built ? `${built} built` : NOTHING_BUILT_COUNT, title: ALL_TITLE, isDisabled: false };
  if (!built) return { count: NOTHING_BUILT_COUNT, title: NOTHING_BUILT_TITLE, isDisabled: true };
  return { count: `${built} built`, title: BUILT_ONLY_TITLE, isDisabled: false };
};
