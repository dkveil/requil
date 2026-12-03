import { clickDom, inPage } from '../interact.mjs';

const FILTERS = ['all', 'migrate', 'partial', 'skip'];

const extractMigration = () => {
  const P = window.__parity;
  return { layer: P.serialize(P.q('#migration-layer')), chrome: P.chrome() };
};

export const collectMigration = async ({ side, state }) => {
  await side.driver.applyState({ ...state.saved, tab: 'migration' });
  const result = {};
  for (const filter of FILTERS) {
    const selector = `#migration-layer [data-mig-filter="${filter}"]`;
    result[filter] = (await clickDom(side, selector)) ? await inPage(side, extractMigration) : { missing: selector };
  }
  return result;
};
