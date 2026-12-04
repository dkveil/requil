import { join } from 'node:path';
import { openApp, settle, waitForPage } from '../docs-core/page-helpers.mjs';
import { SCREENSHOTS_DIR } from '../support/paths.mjs';
import { LINKS_VIEW_ID, PROJECT_ID, QUIET_VIEW_ID } from './fixture-project.mjs';
import { activate, allAddresses, appears, centerOf, check, clickNode, dblclickNode, dragBetween, edgeSegments, hoverNode, node, viewState, visibleAddresses, waitUntil } from './helpers.mjs';
import { indexExpectations } from './index-expectations.mjs';

const ALL_ON = { loyalty: true, preorders: true };

const transformOf = (page, address) => page.evaluate((selector) => document.querySelector(selector)?.style.transform ?? '', node(address));

const sameList = (left, right) => JSON.stringify(left) === JSON.stringify(right);

const graphChecks = async (page, dir) => {
  const expected = indexExpectations(dir);
  await page.evaluate((switches) => window.blueprint.applyState({ switches }), ALL_ON);
  await settle(page);
  const addresses = await allAddresses(page);
  const segments = await edgeSegments(page);
  await page.evaluate(() => window.blueprint.applyState({ switches: { loyalty: false, preorders: true } }));
  const stampsHidden = await waitUntil(async () => !(await visibleAddresses(page)).includes('screen/stamps'));
  const preorderShown = (await visibleAddresses(page)).includes('screen/preorder-form');
  await page.evaluate(() => window.blueprint.applyState({ switches: { loyalty: false, preorders: false } }));
  const preorderHidden = await waitUntil(async () => !(await visibleAddresses(page)).includes('screen/preorder-form'));
  await page.evaluate(() => window.blueprint.applyState({ switches: { loyalty: false, preorders: true } }));
  await settle(page);
  return [
    check('links view: one node per entity, feature, concept and stage of the index', sameList(addresses, expected.addresses), `${addresses.length} vs ${expected.addresses.length}`),
    check('links view: one edge per linked pair of the index (mentions off)', segments === expected.edgeCount, `${segments} vs ${expected.edgeCount}`),
    check('links view: the switch state hides entities that are off and shows those that are on', stampsHidden && preorderShown && preorderHidden),
  ];
};

const filterChecks = async (page) => {
  await page.click('.bp-lg-legend-row[data-group="store"]');
  const hidden = await waitUntil(async () => !(await visibleAddresses(page)).some((address) => address.startsWith('store/')));
  const saved = (await viewState(page, LINKS_VIEW_ID)).hidden ?? [];
  await page.click('.bp-lg-legend-row[data-group="store"]');
  const back = await waitUntil(async () => (await visibleAddresses(page)).includes('store/orders'));
  await hoverNode(page, 'screen/home');
  const dimmed = await appears(page, '.bp-lg[data-dim] .bp-lg-focus');
  const focused = await page.evaluate(() => [...document.querySelectorAll('.bp-lg-focus .bp-lg-node')].map((item) => item.getAttribute('data-address')).sort());
  await page.mouse.move(8, 500);
  const undimmed = await waitUntil(() => page.evaluate(() => !document.querySelector('.bp-lg[data-dim]')));
  await page.fill('.bp-lg-search', 'api');
  const matchCount = await waitUntil(async () => (await page.textContent('.bp-lg-matches').catch(() => '')) === '3');
  const matches = await page.evaluate(() => [...document.querySelectorAll('.bp-lg-focus .bp-lg-node')].map((item) => item.getAttribute('data-address')).sort());
  await page.fill('.bp-lg-search', '');
  return [
    check('links view: a legend row hides and shows its kind and the choice is saved', hidden && back && saved.includes('store')),
    check('links view: hover dims the rest and highlights the node with its neighbours', dimmed && undimmed && sameList(focused, ['screen/home', 'screen/menu', 'service/catalog-api']), focused.join(',')),
    check('links view: search highlights the matches', matchCount && sameList(matches, ['service/catalog-api', 'service/mail-api', 'service/orders-api']), matches.join(',')),
  ];
};

const selectionChecks = async (page) => {
  await clickNode(page, 'service/orders-api');
  const details = await waitUntil(async () => (await page.textContent('#bp-details h2').catch(() => '')) === 'Orders API');
  const selected = (await viewState(page, LINKS_VIEW_ID)).selected;
  await page.click('.bp-lg-depth [role=radio]:first-child');
  const near = await waitUntil(async () => sameList(await visibleAddresses(page), ['screen/basket', 'screen/preorder-form', 'service/orders-api', 'store/orders', 'store/products']));
  await page.click('.bp-lg-depth [role=radio]:last-child');
  await waitUntil(async () => (await visibleAddresses(page)).length > 5);
  await dblclickNode(page, 'store/orders');
  const opened = await waitForPage(page, 'store/orders');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.bp-page-layer', { state: 'detached' }).catch(() => null);
  await clickNode(page, 'store/products');
  await page.locator('#bp-viewport').focus().catch(() => null);
  await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
  await page.keyboard.press('Enter');
  const entered = await waitForPage(page, 'store/products');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.bp-page-layer', { state: 'detached' }).catch(() => null);
  return [
    check('links view: a click selects the node and opens its details', details && selected === 'service/orders-api'),
    check('links view: depth 1 keeps the selection and its neighbours', near, (await visibleAddresses(page)).join(',')),
    check('links view: a double click or Enter opens the entity page', opened && entered),
  ];
};

const pinChecks = async (page, url) => {
  const start = await centerOf(page, `${node('store/archive')} .bp-lg-shape`);
  const before = await transformOf(page, 'store/archive');
  await dragBetween(page, start, { x: start.x + 160, y: start.y + 90 });
  const pinned = await waitUntil(async () => !!(await viewState(page, LINKS_VIEW_ID)).pins?.['store/archive']);
  const moved = await transformOf(page, 'store/archive');
  await page.waitForTimeout(500);
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light`);
  await page.waitForSelector(node('store/archive'));
  const reloaded = await transformOf(page, 'store/archive');
  const unpin = await appears(page, '.bp-lg-unpin');
  await page.click('.bp-lg-unpin');
  const cleared = await waitUntil(async () => !Object.keys((await viewState(page, LINKS_VIEW_ID)).pins ?? {}).length);
  return [
    check('links view: dragging a node pins it and the pin survives a reload', pinned && moved !== before && reloaded === moved, `${before} -> ${moved} -> ${reloaded}`),
    check('links view: "Unpin all" clears the pins', unpin && cleared),
  ];
};

const quietChecks = async (page) => {
  await activate(page, QUIET_VIEW_ID);
  await page.waitForSelector('.bp-lg-node');
  await settle(page);
  const addresses = await allAddresses(page);
  const expected = ['screen/basket', 'screen/home', 'screen/menu', 'screen/preorder-form', 'service/catalog-api', 'service/orders-api', 'store/orders', 'store/products'];
  return [check('links view: kinds, relations and hideOrphans narrow the graph', sameList(addresses, expected), addresses.join(','))];
};

export const linksChecks = async (page, url, dir) => {
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light`);
  await activate(page, LINKS_VIEW_ID);
  const drawn = await appears(page, '.bp-lg-node');
  await settle(page);
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'link-graph-light.png') });
  const checks = [check('links view: the graph is drawn with zero configuration', drawn)];
  checks.push(...(await graphChecks(page, dir)));
  checks.push(...(await filterChecks(page)));
  checks.push(...(await selectionChecks(page)));
  checks.push(...(await pinChecks(page, url)));
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=dark`);
  await page.waitForSelector('.bp-lg-node');
  await settle(page);
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'link-graph-dark.png') });
  checks.push(...(await quietChecks(page)));
  return checks;
};
