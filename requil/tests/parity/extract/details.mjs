import { clickDom, clickWorld, inPage } from '../interact.mjs';
import { ALL, planned, sampleFor, unique } from './plan.mjs';

const OPEN_QUESTIONS = 'open-questions';

const extractDetails = () => {
  const P = window.__parity;
  const rowKey = (row) => row.dataset.feature || row.querySelector('[data-details]')?.dataset.details || '?';
  return {
    panel: P.serialize(P.q('#details')),
    openRows: P.qa('#feature-list .row.open').map(rowKey),
    chrome: P.chrome(),
  };
};

const discoverTargets = () => {
  const P = window.__parity;
  return {
    details: P.qa('#feature-list [data-details]').map((button) => button.dataset.details),
    tableDecisions: P.qa('#tables [data-decision]').map((button) => ({ table: button.closest(P.prefixSelector('.table'))?.dataset.id, decision: button.dataset.decision })),
  };
};

const discoverHop = () => window.__parity.qa('#details .hop-feature[data-details]').map((button) => button.dataset.details);

const targetSelector = (target) => {
  if (target.kind === 'details') return `#feature-list [data-details="${target.id}"]`;
  if (target.kind === 'open-questions') return '#open-questions';
  if (target.kind === 'hop') return `#details .hop-feature[data-details="${target.id}"]`;
  return `#tables [data-id="${target.table}"] [data-decision="${target.decision}"]`;
};

const targetKey = (target) => {
  if (target.kind === 'details') return `details:${target.id}`;
  if (target.kind === 'open-questions') return OPEN_QUESTIONS;
  if (target.kind === 'hop') return `open-questions>hop:${target.id}`;
  return `table-decision:${target.table}:${target.decision}`;
};

const planTargets = async (side, plan) => {
  const found = await inPage(side, discoverTargets);
  const details = sampleFor(plan, unique(found.details), { fixed: ALL, random: 6 });
  const tableDecisions = sampleFor(plan, found.tableDecisions, { fixed: ALL, random: 1 });
  const targets = details.map((id) => ({ kind: 'details', id }));
  targets.push({ kind: 'open-questions' });
  const hops = (await clickDom(side, '#open-questions')) ? await inPage(side, discoverHop) : [];
  await clickDom(side, '#open-questions');
  targets.push(...sampleFor(plan, unique(hops), { fixed: 2, random: 1 }).map((id) => ({ kind: 'hop', id })));
  targets.push(...tableDecisions.map((item) => ({ kind: 'table-decision', ...item })));
  return targets;
};

export const collectDetails = async ({ side, state, plan }) => {
  await side.driver.applyState({ ...state.saved, tab: 'model', panelOpen: true });
  const targets = await planned(plan, 'details', () => planTargets(side, plan));
  await side.driver.applyState({ ...state.saved, tab: 'model', panelOpen: true });
  const result = {};
  for (const target of targets) {
    const selector = targetSelector(target);
    const click = target.kind === 'table-decision' ? clickWorld : clickDom;
    let found = await click(side, selector);
    if (!found && target.kind === 'hop' && (await clickDom(side, '#open-questions'))) found = await click(side, selector);
    result[targetKey(target)] = found ? await inPage(side, extractDetails) : { missing: selector };
  }
  return result;
};
