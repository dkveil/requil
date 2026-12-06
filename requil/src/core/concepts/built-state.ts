import { isRecord } from '@core/data';
import type { Bundle } from '@core/model';
import { conceptStages } from './concept-stages';

export type BuiltState = { tracks: boolean; built: number };

const STATE_KEY = 'state';
const BUILT_STATE = 'built';

type StateCount = { states: number; built: number };

const countStates = (value: unknown, count: StateCount) => {
  if (Array.isArray(value)) {
    for (const item of value) countStates(item, count);
    return;
  }
  if (!isRecord(value)) return;
  if (STATE_KEY in value) count.states += 1;
  if (value[STATE_KEY] === BUILT_STATE) count.built += 1;
  for (const item of Object.values(value)) countStates(item, count);
};

export const builtStateOf = (bundle: Bundle): BuiltState => {
  const count: StateCount = { states: 0, built: 0 };
  for (const entities of Object.values(bundle.entities)) for (const entity of entities) countStates(entity.data, count);
  const hasStages = bundle.concepts.some((concept) => conceptStages(concept).length > 0);
  return { tracks: count.states > 0 || hasStages, built: count.built };
};
