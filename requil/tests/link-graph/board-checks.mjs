import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { openApp, settle } from '../docs-core/page-helpers.mjs';
import { SCREENSHOTS_DIR } from '../support/paths.mjs';
import { BLANK_VIEW_ID, BOARD_VIEW_ID, PROJECT_ID } from './fixture-project.mjs';
import { activate, appears, check, disappears, dragBetween, readText, waitUntil } from './helpers.mjs';

const DIALOG = '.bp-create-dialog';
const CONFIRM = '.bp-board-confirm';
const card = (id) => `.bp-table[data-id="${id}"]`;

const linkCards = async (page, sourceId, targetId) => {
  await page.hover(card(sourceId));
  const handle = await page.locator(`${card(sourceId)} .bp-link-handle`).boundingBox();
  const target = await page.locator(card(targetId)).boundingBox();
  if (!handle || !target) return false;
  await dragBetween(page, { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 }, { x: target.x + target.width / 2, y: target.y + 14 });
  return true;
};

const edgePoint = (page, key) =>
  page.evaluate((refKey) => {
    const path = document.querySelector(`[data-ref-edge="${refKey}"]`);
    if (!(path instanceof SVGPathElement)) return null;
    const matrix = path.getScreenCTM();
    if (!matrix) return null;
    const total = path.getTotalLength();
    for (let step = 1; step < 20; step += 1) {
      const point = path.getPointAtLength((total * step) / 20);
      const screen = { x: point.x * matrix.a + matrix.e, y: point.y * matrix.d + matrix.f };
      if (document.elementFromPoint(screen.x, screen.y) === path) return screen;
    }
    return null;
  }, key);

const menuChecks = async (page) => {
  const readOnlyHandle = !(await page.$(`${card('preorder-form')} .bp-link-handle`));
  await page.click(card('preorder-form'), { button: 'right' });
  await page.waitForSelector('.bp-board-menu');
  const lockedMenu = await page.evaluate(() => ['edit', 'delete'].every((action) => document.querySelector(`.bp-board-menu [data-bp-action="${action}"]`)?.getAttribute('aria-disabled') === 'true'));
  await page.keyboard.press('Escape');
  await page.click(card('menu'), { button: 'right' });
  await page.waitForSelector('.bp-board-menu');
  const actions = await page.evaluate(() => [...document.querySelectorAll('.bp-board-menu [data-bp-action]')].map((item) => `${item.getAttribute('data-bp-action')}:${item.getAttribute('aria-disabled')}`).join(','));
  await page.click('.bp-board-menu [data-bp-action="edit"]');
  const editor = await appears(page, `${DIALOG}.bp-board-edit [data-field="name"] input`);
  await page.keyboard.press('Escape');
  await disappears(page, DIALOG);
  return [
    check('board: a read-only card has no link handle and no Edit or Delete', readOnlyHandle && lockedMenu),
    check('board: the card menu offers Open page, Edit and Delete, Edit opens the form', actions === 'open-page:null,edit:false,delete:false' && editor, actions),
  ];
};

const linkChecks = async (page, dir) => {
  await linkCards(page, 'home', 'mail-api');
  const one = await waitUntil(() => /uses:[\s\S]*mail-api/.test(readText(dir, 'entities/screen/home.md') ?? ''));
  const drawn = await appears(page, '[data-ref-edge="screen/home#uses=mail-api"]');
  await linkCards(page, 'catalog-api', 'orders');
  const menu = await appears(page, '.bp-board-menu [data-bp-field="writes"]');
  const fields = await page.evaluate(() => [...document.querySelectorAll('.bp-board-menu [data-bp-field]')].map((item) => item.getAttribute('data-bp-field')).join(','));
  await page.click('.bp-board-menu [data-bp-field="writes"]');
  const several = await waitUntil(() => /writes:[\s\S]*orders/.test(readText(dir, 'entities/service/catalog-api.md') ?? ''));
  const productsBefore = readText(dir, 'entities/store/products.md');
  await linkCards(page, 'products', 'home');
  const refused = await appears(page, '.bp-board-notice');
  const notice = (await page.textContent('.bp-board-notice').catch(() => '')) ?? '';
  await page.click('.bp-board-notice button');
  await linkCards(page, 'home', 'basket');
  const asked = await appears(page, CONFIRM);
  await page.click(`${CONFIRM} button[type=submit]`);
  const replaced = await waitUntil(() => /next: basket/.test(readText(dir, 'entities/screen/home.md') ?? ''));
  return [
    check('board: dragging to a card with one matching field writes the reference', one && drawn),
    check('board: several matching fields ask which one', menu && fields === 'reads,writes' && several, fields),
    check('board: no matching field refuses the drop with a reason', refused && notice.includes('No reference field') && readText(dir, 'entities/store/products.md') === productsBefore, notice),
    check('board: a single field that is set asks before replacing', asked && replaced),
  ];
};

const deleteChecks = async (page, dir) => {
  await settle(page);
  const point = await edgePoint(page, 'screen/home#next=basket');
  if (point) await page.mouse.click(point.x, point.y);
  const selected = await appears(page, '#bp-edges .bp-selected [data-ref-edge="screen/home#next=basket"]');
  await page.keyboard.press('Delete');
  const asked = await appears(page, CONFIRM);
  await page.click(`${CONFIRM} button[type=submit]`);
  const removed = await waitUntil(() => !/next:/.test(readText(dir, 'entities/screen/home.md') ?? 'next:'));
  return [check('board: a selected reference edge is removed with Delete after a confirmation', selected && asked && removed, JSON.stringify(point))];
};

const rollbackChecks = async (page, dir) => {
  const route = `**/api/projects/${PROJECT_ID}/entities/screen/basket`;
  await page.route(route, (request) =>
    request.request().method() === 'PATCH' ? request.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'refused by the test' }) }) : request.continue(),
  );
  const before = readText(dir, 'entities/screen/basket.md');
  await linkCards(page, 'basket', 'mail-api');
  const notice = await appears(page, '.bp-board-notice');
  const message = (await page.textContent('.bp-board-notice').catch(() => '')) ?? '';
  const gone = await disappears(page, '[data-ref-edge="screen/basket#uses=mail-api"]');
  await page.unroute(route);
  await page.click('.bp-board-notice button');
  return [check('board: a refused write rolls the new edge back and says why', notice && message.includes('refused by the test') && gone && readText(dir, 'entities/screen/basket.md') === before, message)];
};

const emptyChecks = async (page, dir) => {
  await activate(page, BLANK_VIEW_ID);
  const empty = await appears(page, '.bp-board-empty [data-bp-action="copy-prompt"]');
  const add = !!(await page.$('.bp-board-empty [data-bp-action="add-card"]'));
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'link-graph-empty-board.png') });
  await page.click('.bp-board-empty [data-bp-action="copy-prompt"]');
  const prompt = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  const root = await page.evaluate(() => window.blueprint.bundle?.root ?? '');
  const click = { x: 760, y: 520 };
  const view = await page.evaluate(() => window.blueprint.view);
  const world = { x: (click.x - view.x) / view.z, y: (click.y - view.y) / view.z };
  await page.mouse.dblclick(click.x, click.y);
  const form = await appears(page, `${DIALOG} [data-field="name"] input`);
  await page.fill(`${DIALOG} [data-field="name"] input`, 'Seasonal box');
  await page.click(`${DIALOG} .bp-editor-save`);
  await disappears(page, DIALOG);
  const created = await waitUntil(() => readdirSync(join(dir, 'entities/idea')).some((file) => file !== '_order.yaml'));
  const id = readdirSync(join(dir, 'entities/idea')).find((file) => file.endsWith('.md'))?.replace(/\.md$/, '') ?? '';
  const shown = await appears(page, card(id));
  const position = await page.evaluate((key) => window.blueprint.state.layout[key]?.positions, BLANK_VIEW_ID);
  const placed = position?.[id];
  const near = !!placed && Math.abs(placed.x - world.x) <= 20 && Math.abs(placed.y - world.y) <= 20;
  return [
    check('board: an empty board offers "Add a card" and "Copy a prompt for an agent"', empty && add),
    check('board: the prompt names the project path, the view file and the skills', !!root && prompt.includes(root) && prompt.includes(`views/${BLANK_VIEW_ID}.yaml`) && prompt.includes('requil-edit'), prompt.slice(0, 120)),
    check('board: a double click creates a card where the user clicked', form && created && shown && near, `${JSON.stringify(placed)} vs ${JSON.stringify(world)}`),
  ];
};

export const boardChecks = async (page, url, dir) => {
  await openApp(page, `${url}/?project=${PROJECT_ID}&theme=light`);
  await activate(page, BOARD_VIEW_ID);
  await page.waitForSelector(card('home'));
  await page.click('#bp-zoom-fit');
  await settle(page);
  const checks = [...(await menuChecks(page))];
  checks.push(...(await linkChecks(page, dir)));
  checks.push(...(await deleteChecks(page, dir)));
  checks.push(...(await rollbackChecks(page, dir)));
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'link-graph-board.png') });
  checks.push(...(await emptyChecks(page, dir)));
  return checks;
};
