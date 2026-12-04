import { join } from 'node:path';
import { openApp, settle, waitForPage } from '../docs-core/page-helpers.mjs';
import { SCREENSHOTS_DIR } from '../support/paths.mjs';
import { PROJECT_ID } from './fixture-project.mjs';
import { appears, check, clickNode, waitUntil } from './helpers.mjs';

const PAGE_STATE_KEY = '@page';
const LOCAL_NODES = '.bp-local-graph .bp-lg-base .bp-lg-node';

const localAddresses = (page) => page.evaluate((selector) => [...document.querySelectorAll(selector)].map((item) => item.getAttribute('data-address')).sort(), LOCAL_NODES);

const isExpanded = (page) => page.getAttribute('.bp-local-graph-toggle', 'aria-expanded');

export const localGraphChecks = async (page, url) => {
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light&page=service/orders-api`);
  const drawn = await appears(page, LOCAL_NODES);
  await settle(page);
  const near = await localAddresses(page);
  await page.locator('.bp-local-graph').scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'link-graph-local.png') });
  await page.click('.bp-local-graph [role=radio]:last-child');
  const wider = await waitUntil(async () => (await localAddresses(page)).length > near.length);
  await page.click('.bp-local-graph [role=radio]:first-child');
  await waitUntil(async () => (await localAddresses(page)).length === near.length);
  await clickNode(page, 'store/orders', '.bp-local-graph .bp-lg-base');
  const navigated = await waitForPage(page, 'store/orders');
  await page.click('.bp-local-graph-toggle');
  const collapsed = (await isExpanded(page)) === 'false' && !(await page.$(LOCAL_NODES));
  const saved = await waitUntil(() => page.evaluate((key) => window.blueprint.state.views[key]?.localGraph === false, PAGE_STATE_KEY));
  await page.waitForTimeout(500);
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light&page=store/orders`);
  await page.waitForSelector('.bp-local-graph-toggle');
  const stays = (await isExpanded(page)) === 'false';
  await page.click('.bp-local-graph-toggle');
  const reopened = await appears(page, LOCAL_NODES);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.bp-page-layer', { state: 'detached' }).catch(() => null);
  return [
    check('local graph: the page shows the entity with its neighbours', drawn && JSON.stringify(near) === JSON.stringify(['screen/basket', 'screen/preorder-form', 'service/orders-api', 'store/orders', 'store/products']), near.join(',')),
    check('local graph: depth 2 reaches further', wider),
    check('local graph: a click on a neighbour opens its page', navigated),
    check('local graph: the block collapses and remembers it after a reload', collapsed && saved && stays && reopened),
  ];
};
