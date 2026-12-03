import { clickDom, inPage } from '../interact.mjs';

const MODEL_CARDS = '#tables .table';

const extractModel = () => {
  const P = window.__parity;
  return {
    cards: P.qa('#tables > *').map(P.serialize),
    edges: P.qa('#edges > g').map(P.serialize),
    chrome: P.chrome(),
  };
};

const extractOverlaps = (selector) => window.__parity.overlapPairs(selector);

export const collectModel = async ({ side, state, want }) => {
  await side.driver.applyState({ ...state.saved, tab: 'model' });
  const model = want.has('model') ? { initial: await inPage(side, extractModel) } : null;
  const arranged = await clickDom(side, '#auto-layout');
  if (model) model.arranged = arranged ? await inPage(side, extractModel) : { missing: '#auto-layout' };
  const overlaps = want.has('overlaps') ? { 'model-arranged': arranged ? await inPage(side, extractOverlaps, MODEL_CARDS) : ['missing #auto-layout'] } : null;
  return { model, overlaps };
};
