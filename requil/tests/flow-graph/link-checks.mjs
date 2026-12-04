import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';
import { BOARD_VIEW_ID, FIGMA_URL, FIXTURE_VIEW_ID, PASTED_URL } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const TREE_ICON = '.bp-diagram > .bp-node-links .bp-link-icon';
const cardSelector = (id) => `.bp-table[data-id$="${id}"]`;
const CARD_ICON = (id) => `${cardSelector(id)} .bp-card-links .bp-link-icon`;

const readIcon = (page, selector) =>
  page.evaluate((target) => {
    const icon = document.querySelector(target);
    if (!icon) return null;
    return {
      href: icon.getAttribute('href'),
      target: icon.getAttribute('target'),
      rel: icon.getAttribute('rel'),
      label: icon.getAttribute('aria-label'),
      title: icon.getAttribute('title'),
      isDesign: icon.hasAttribute('data-design'),
    };
  }, selector);

const pressWithoutNavigation = (page, selector) =>
  page.evaluate((target) => {
    const icon = document.querySelector(target);
    if (!icon) return false;
    icon.addEventListener('click', (event) => event.preventDefault(), { once: true });
    const box = icon.getBoundingClientRect();
    const init = { bubbles: true, cancelable: true, clientX: box.left + 4, clientY: box.top + 4, button: 0, pointerId: 1, isPrimary: true };
    icon.dispatchEvent(new PointerEvent('pointerdown', init));
    icon.dispatchEvent(new PointerEvent('pointerup', init));
    icon.dispatchEvent(new MouseEvent('click', init));
    return true;
  }, selector);

const treeIconChecks = async (page) => {
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), FIXTURE_VIEW_ID);
  await page.click('#bp-zoom-fit');
  await settle(page);
  const icon = await readIcon(page, TREE_ICON);
  const pressed = await pressWithoutNavigation(page, TREE_ICON);
  await settle(page);
  const selected = await page.evaluate(() => !!document.querySelector('.bp-node.bp-sel') || !document.querySelector('#bp-node-detail')?.hidden);
  return [
    {
      label: 'link icon: a tree node shows the Figma mark that opens the frame in a new tab',
      ok: !!icon && icon.href === FIGMA_URL && icon.target === '_blank' && icon.rel === 'noopener noreferrer' && icon.isDesign && icon.label === 'figma (figma.com)',
      detail: JSON.stringify(icon),
    },
    { label: 'link icon: pressing it does not select the node', ok: pressed && !selected, detail: String(selected) },
  ];
};

const openCard = async (page, id) => {
  await page.click(cardSelector(id), { position: { x: 30, y: 12 } });
  await page.waitForSelector('#bp-details:not([hidden])', { timeout: TIMEOUT_MS });
};

const waitForFile = async (path, text) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if ((await readFile(path, 'utf8').catch(() => '')).includes(text)) return true;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return false;
};

const addLinkChecks = async (page, projectDir) => {
  await openCard(page, 'catalog');
  await page.click('#bp-details [data-link-field="figma"] .bp-add-link');
  await page.fill('.bp-dialog input[type="url"]', 'ftp://example.com/specs');
  await page.click('.bp-dialog [type="submit"]');
  const refused = await page.textContent('.bp-dialog .bp-dialog-error').catch(() => '');
  await page.fill('.bp-dialog input[type="url"]', PASTED_URL);
  await page.click('.bp-dialog [type="submit"]');
  const written = await waitForFile(join(projectDir, 'entities/step/catalog.md'), `figma: ${PASTED_URL}`);
  await page.waitForSelector('#bp-details [data-link-field="figma"] .bp-link-field-host', { timeout: TIMEOUT_MS }).catch(() => null);
  const host = await page.textContent('#bp-details [data-link-field="figma"] .bp-link-field-host').catch(() => '');
  const cardIcon = await readIcon(page, CARD_ICON('catalog'));
  return [
    { label: 'add link: an invalid URL is refused in the dialog', ok: !!refused && refused.includes('http'), detail: String(refused) },
    { label: 'add link: a pasted URL is written through the patch path', ok: written },
    { label: 'add link: the panel and the card show the new link', ok: host === 'example.com' && !!cardIcon && !cardIcon.isDesign && cardIcon.href === PASTED_URL, detail: JSON.stringify({ host, cardIcon }) },
  ];
};

export const linkChecks = async (page, projectDir) => {
  const tree = await treeIconChecks(page);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), BOARD_VIEW_ID);
  await page.waitForSelector('.bp-table', { timeout: TIMEOUT_MS });
  await settle(page);
  const card = await readIcon(page, CARD_ICON('order-detail'));
  return [
    ...tree,
    { label: 'link icon: a graph card shows the Figma mark', ok: !!card && card.isDesign && card.href === FIGMA_URL, detail: JSON.stringify(card) },
    ...(await addLinkChecks(page, projectDir)),
  ];
};
