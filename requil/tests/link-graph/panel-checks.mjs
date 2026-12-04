import { openApp, settle } from '../docs-core/page-helpers.mjs';
import { LINKS_VIEW_ID, PROJECT_ID } from './fixture-project.mjs';
import { activate, appears, check, clickNode } from './helpers.mjs';

const zIndexOf = (page, selector) => page.evaluate((target) => Number(getComputedStyle(document.querySelector(target) ?? document.body).zIndex) || 0, selector);

const press = (page, selector) =>
  page.evaluate((target) => document.querySelector(target)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })), selector);

export const panelChecks = async (page, url) => {
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light`);
  await activate(page, LINKS_VIEW_ID);
  await page.waitForSelector('.bp-lg-node');
  await clickNode(page, 'service/orders-api');
  const opened = await appears(page, '#bp-details');
  await settle(page);
  await press(page, '#bp-links-legend .bp-lg-legend');
  const legendFirst = (await zIndexOf(page, '#bp-links-legend')) > (await zIndexOf(page, '#bp-details'));
  await press(page, '#bp-details .bp-body');
  const detailsFirst = (await zIndexOf(page, '#bp-details')) > (await zIndexOf(page, '#bp-links-legend'));
  for (let round = 0; round < 6; round += 1) {
    await press(page, round % 2 ? '#bp-details .bp-body' : '#bp-links-legend .bp-lg-legend');
  }
  const layered = await page.evaluate(() => document.querySelectorAll('[data-bp-panel-layer]').length);
  const top = await zIndexOf(page, '#bp-links-legend');
  await page.click('#bp-tabs .bp-project-switch');
  const menuAbove = (await appears(page, '.bp-menu')) && (await zIndexOf(page, '.bp-menu')) > top;
  await page.keyboard.press('Escape');
  return [
    check('panels: the panel pressed last is on top (legend, then details)', opened && legendFirst && detailsFirst),
    check('panels: the order stays bounded and menus stay above every panel', layered <= 3 && menuAbove, `${layered} layered, top ${top}`),
  ];
};
