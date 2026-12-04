import { FIXTURE_VIEW_ID } from './fixture-project.mjs';
import { boxOf, entrySelector, eyeSelector, isShown, readDiagram, readIndex, reload, rowAttribute, settle, settleAnimation } from './page-helpers.mjs';

const DRAG_TARGET = { x: 640, y: 420 };
const PANEL_DRAG_TARGET = { x: 900, y: 200 };
const DRAG_STEPS = 8;
const POSITION_TOLERANCE_PX = 2;

const spotlightChecks = async (page, total) => {
  const before = await readDiagram(page);
  await page.click(entrySelector('browse'));
  await settleAnimation(page);
  const lit = await readDiagram(page);
  const pressed = await page.getAttribute(entrySelector('browse'), 'aria-pressed');
  const checks = [
    { label: 'a click keeps every node', ok: lit.nodes.length === total, detail: `${lit.nodes.length}/${total}` },
    {
      label: 'nodes outside the subtree are dimmed, the subtree is not',
      ok: lit.outside.includes('account') && lit.outside.includes('start') && !lit.outside.some((id) => ['browse', 'search', 'details', 'checkout'].includes(id)),
      detail: lit.outside.join(','),
    },
    { label: 'the canvas zooms and pans to the subtree', ok: lit.transform !== before.transform, detail: `${before.transform} -> ${lit.transform}` },
    { label: 'the entry is pressed, descendants are part of the focus', ok: pressed === 'true' && (await rowAttribute(page, 'checkout', 'data-bp-spot')) === 'in' && (await rowAttribute(page, 'account', 'data-bp-spot')) === 'out', detail: String(pressed) },
  ];
  await page.click(entrySelector('browse'));
  await settleAnimation(page);
  const cleared = await readDiagram(page);
  checks.push({ label: 'a second click clears the focus', ok: cleared.dimmed === 0 && (await readIndex(page)).allPressed === 'true', detail: `${cleared.dimmed} dimmed` });
  await page.click(entrySelector('account'));
  await settleAnimation(page);
  await page.keyboard.press('Escape');
  await settleAnimation(page);
  const escaped = await readDiagram(page);
  checks.push({ label: 'Escape clears the focus', ok: escaped.dimmed === 0, detail: `${escaped.dimmed} dimmed` });
  return checks;
};

const visibilityChecks = async (page, total) => {
  await page.click(eyeSelector('account'));
  await settle(page);
  const hidden = await readDiagram(page);
  const checks = [
    {
      label: 'the eye hides the whole subtree',
      ok: hidden.nodes.length === total - 3 && !hidden.nodes.some((id) => ['account', 'profile', 'settings'].includes(id)),
      detail: hidden.nodes.join(','),
    },
    { label: 'descendants of a hidden entry have no eye', ok: !(await page.$(eyeSelector('profile'))), detail: '' },
  ];
  await reload(page);
  const reloaded = await readDiagram(page);
  const eyePressed = await page.getAttribute(eyeSelector('account'), 'aria-pressed');
  checks.push({ label: 'hidden entries persist across a reload', ok: !reloaded.nodes.includes('account') && eyePressed === 'true', detail: reloaded.nodes.join(',') });
  const index = await readIndex(page);
  checks.push({ label: '"show all" appears while something is hidden', ok: index.showAll, detail: '' });
  await page.click('#bp-flow-index .bp-show-all');
  await settle(page);
  const shown = await readDiagram(page);
  checks.push({ label: '"show all" shows every node again', ok: shown.nodes.length === total && !(await readIndex(page)).showAll, detail: `${shown.nodes.length}/${total}` });
  await page.click(eyeSelector('browse'));
  await page.click('#bp-zoom-fit');
  await settle(page);
  await page.click('#bp-flows-layer [data-node="back"]');
  await settleAnimation(page);
  const jumped = await readDiagram(page);
  checks.push({ label: 'a jump to a hidden node shows it', ok: jumped.nodes.includes('checkout') && jumped.nodes.includes('browse'), detail: jumped.nodes.join(',') });
  return checks;
};

const islandChecks = async (page) => {
  const index = await readIndex(page);
  return [
    { label: 'the auto mode is not offered', ok: !index.modes.includes('auto') && index.modes.length > 0, detail: index.modes.join(',') },
    { label: 'legend island present and not inside the list', ok: index.legendIsland && index.legendInList === 0, detail: JSON.stringify(index) },
  ];
};

const dragBy = async (page, selector, target) => {
  const box = await boxOf(page, selector);
  if (!box) return;
  await page.mouse.move(box.left + Math.min(40, box.width / 2), box.top + Math.min(16, box.height / 2));
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: DRAG_STEPS });
  await page.mouse.up();
  await settle(page);
};

const exclusiveIn = async (page, label, isOpen) => {
  const toggle = await isShown(page, '#bp-features-toggle');
  const panel = await isShown(page, '#bp-features');
  return { label: `only the ${isOpen ? 'open panel' : 'closed button'} is visible ${label}`, ok: isOpen ? panel && !toggle : toggle && !panel, detail: JSON.stringify({ toggle, panel }) };
};

const featuresDragChecks = async (page) => {
  const start = await boxOf(page, '#bp-features-toggle');
  if (!start) return [{ label: 'the closed features button is shown', ok: false, detail: 'no #bp-features-toggle' }];
  const checks = [await exclusiveIn(page, 'at rest', false)];
  await dragBy(page, '#bp-features-toggle', DRAG_TARGET);
  const moved = await boxOf(page, '#bp-features-toggle');
  checks.push({ label: 'dragging the closed features button moves it and keeps the panel closed', ok: !!moved && moved.left !== start.left && !(await isShown(page, '#bp-features')), detail: JSON.stringify({ start, moved }) });
  await page.click('#bp-features-toggle');
  await settle(page);
  const panel = await boxOf(page, '#bp-features');
  const isSameSpot = !!moved && !!panel && Math.abs(panel.left - moved.left) <= POSITION_TOLERANCE_PX && Math.abs(panel.top - moved.top) <= POSITION_TOLERANCE_PX;
  checks.push({ label: 'the features panel opens where the button was dropped', ok: isSameSpot, detail: JSON.stringify({ moved, panel }) });
  checks.push(await exclusiveIn(page, 'after opening', true));
  await dragBy(page, '#bp-features > header', PANEL_DRAG_TARGET);
  checks.push(await exclusiveIn(page, 'after dragging the open panel', true));
  await reload(page);
  checks.push(await exclusiveIn(page, 'after a reload with the panel open', true));
  await page.click('#bp-features-close');
  await settle(page);
  checks.push(await exclusiveIn(page, 'after closing', false));
  await page.click('#bp-features-toggle');
  await settle(page);
  checks.push(await exclusiveIn(page, 'after reopening', true));
  await page.click('#bp-features-close');
  await reload(page);
  checks.push(await exclusiveIn(page, 'after a reload with the panel closed', false));
  return checks;
};

const savedFocusCheck = async (page, total) => {
  await page.evaluate((viewId) => window.blueprint.applyState({ views: { [viewId]: { focus: 'browse', cardMode: 'auto' } } }), FIXTURE_VIEW_ID);
  await settle(page);
  const diagram = await readDiagram(page);
  const index = await readIndex(page);
  await page.evaluate((viewId) => window.blueprint.applyState({ views: { [viewId]: {} } }), FIXTURE_VIEW_ID);
  await settle(page);
  return [
    {
      label: 'a saved focus and the auto card mode are ignored: every node, compact diagram',
      ok: diagram.nodes.length === total && diagram.container.includes('bp-diagram') && index.modes.join(',') === 'compact,full',
      detail: `${diagram.nodes.length}/${total} ${diagram.container} ${index.modes.join(',')}`,
    },
  ];
};

export const minimalChecks = async (page, total) => [
  ...(await savedFocusCheck(page, total)),
  ...(await islandChecks(page)),
  ...(await spotlightChecks(page, total)),
  ...(await visibilityChecks(page, total)),
  ...(await featuresDragChecks(page)),
];
