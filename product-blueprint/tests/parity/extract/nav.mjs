import { clickDom, clickWorld, inPage } from '../interact.mjs';
import { NAV_SETUPS, discoverNavActions } from './nav-discovery.mjs';
import { planned } from './plan.mjs';

const extractNav = (target) => {
  const P = window.__parity;
  const visibleTitle = (selector) => {
    const panel = P.q(selector);
    return panel && !panel.hidden ? P.collapse(P.q('h2', panel)?.textContent) : null;
  };
  const describe = (element) => ({ id: element.dataset.id ?? element.dataset.node ?? '?', inWindow: P.isInWindow(element) });
  const targetElement = target.table ? P.q(`#tables [data-id="${target.table}"]`) : target.node ? P.q(`#flows-layer [data-node="${target.node}"]`) : null;
  return {
    tab: P.qa('#tabs [data-tab]').find((button) => button.getAttribute('aria-selected') === 'true')?.dataset.tab ?? null,
    focus: P.q('#flow-index:not([hidden]) [data-focus][aria-pressed="true"]')?.dataset.focus ?? null,
    selected: P.qa('#flows-layer:not([hidden]) .node.sel').map(describe),
    lit: P.qa('#world .table.lit, #world [data-node].lit').map(describe),
    nodeDetail: visibleTitle('#node-detail'),
    details: visibleTitle('#details'),
    target: target.table || target.node ? (targetElement ? describe(targetElement) : { missing: true }) : null,
  };
};

const actionKey = (action) => `${action.kind}:${action.steps.map((step) => step.selector).join(' > ')}`;

const runAction = async (side, state, action) => {
  await side.driver.applyState(NAV_SETUPS[action.setup](state.saved));
  for (const step of action.steps) {
    const click = step.how === 'world' ? clickWorld : clickDom;
    if (!(await click(side, step.selector))) return { missing: step.selector };
  }
  return inPage(side, extractNav, action.target);
};

export const collectNav = async ({ side, state, plan }) => {
  const actions = await planned(plan, 'nav', () => discoverNavActions(side, state, plan));
  const result = {};
  for (const action of actions) result[actionKey(action)] = await runAction(side, state, action);
  return result;
};
