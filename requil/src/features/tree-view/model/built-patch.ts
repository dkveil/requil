import type { EntityPatch } from '@core/model';

const STATE_KEY = 'state';
const BUILT_STATE = 'built';

export const builtPatch = (isBuilt: boolean): EntityPatch => (isBuilt ? { unset: [STATE_KEY] } : { set: { [STATE_KEY]: BUILT_STATE } });
