import { clickDom, inPage } from '../interact.mjs';
import { planned, sampleFor, unique } from './plan.mjs';

const extractSwitchPanel = () => {
  const P = window.__parity;
  const toggle = P.q('#features-toggle');
  return {
    toggle: toggle ? { hidden: toggle.hidden, text: P.collapse(toggle.textContent), count: P.collapse(P.q('#features-count')?.textContent) } : null,
    panel: P.serialize(P.q('#features')),
    chrome: P.chrome(),
  };
};

const discoverActions = () => {
  const P = window.__parity;
  return {
    checkboxes: P.qa('#feature-list input[type=checkbox]').map((input) => input.value),
    options: P.qa('#feature-list [data-option]').filter((button) => button.getAttribute('aria-checked') !== 'true').map((button) => button.dataset.option),
  };
};

const sortedSwitches = (switches) => Object.fromEntries(Object.entries(switches).sort(([a], [b]) => a.localeCompare(b)).map(([id, on]) => [id, !!on]));

const capture = async (side) => ({ effective: sortedSwitches(await side.driver.readSwitches()), ...(await inPage(side, extractSwitchPanel)) });

export const collectSwitches = async ({ side, state, plan }) => {
  await side.driver.applyState({ ...state.saved, tab: 'model', panelOpen: true });
  const result = { initial: await capture(side), actions: {} };
  const actions = await planned(plan, 'switches', async () => {
    const found = await inPage(side, discoverActions);
    return [
      ...sampleFor(plan, unique(found.checkboxes), { fixed: 3, random: 1 }).map((id) => ({ kind: 'checkbox', id })),
      ...sampleFor(plan, unique(found.options), { fixed: 2, random: 1 }).map((id) => ({ kind: 'option', id })),
    ];
  });
  for (const action of actions) {
    const selector = action.kind === 'checkbox' ? `#feature-list input[value="${action.id}"]` : `#feature-list [data-option="${action.id}"]`;
    const found = await clickDom(side, selector);
    result.actions[`${action.kind}:${action.id}`] = found ? await capture(side) : { missing: selector };
  }
  const closed = await clickDom(side, '#features-close');
  result.closed = closed ? await inPage(side, extractSwitchPanel) : { missing: '#features-close' };
  return result;
};
