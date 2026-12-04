import { settle, waitForNoPage, waitForPage } from '../docs-core/page-helpers.mjs';
import { BOARD_VIEW_ID, FIXTURE_PROJECT_ID, PLAN_BEDS_TEXT } from './fixture-project.mjs';
import { appears, cardColumn, check, DIALOG, readText, waitUntil, WAIT_MS } from './browser-helpers.mjs';

const boardColumns = (page) =>
  page.evaluate(() => [...document.querySelectorAll('.bp-kanban-column')].map((column) => `${column.getAttribute('data-column')}:${column.querySelector('.bp-kanban-count')?.textContent}`).join(','));

export const boardChecks = async (page, dir) => {
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), BOARD_VIEW_ID);
  await page.waitForSelector('.bp-kanban-card');
  await settle(page);
  const columns = await boardColumns(page);
  const noStatus = await page.evaluate(() => [...document.querySelectorAll('.bp-kanban-column[data-no-status] .bp-kanban-card')].map((card) => card.getAttribute('data-id')).join(','));
  const locked = await page.evaluate(() => {
    const card = document.getElementById('bp-kanban-card-task-order-bins');
    return { locked: card?.hasAttribute('data-locked'), draggable: card?.getAttribute('draggable'), move: !!card?.querySelector('.bp-kanban-move'), origin: card?.querySelector('.bp-kanban-origin')?.textContent };
  });
  const hidden = await page.evaluate(() => !document.getElementById('bp-kanban-card-task-water-plan'));
  const seedsBefore = readText(dir, 'entities/task/buy-seeds.md') ?? '';
  await page.locator('#bp-kanban-card-task-buy-seeds').dragTo(page.locator('.bp-kanban-column[data-column="doing"]'));
  const dropped = await waitUntil(() => readText(dir, 'entities/task/buy-seeds.md') !== seedsBefore);
  await page.waitForFunction(() => document.getElementById('bp-kanban-card-task-buy-seeds')?.closest('.bp-kanban-column')?.getAttribute('data-column') === 'doing', null, { timeout: WAIT_MS }).catch(() => null);
  await page.locator('#bp-kanban-card-task-plan-beds').dragTo(page.locator('.bp-kanban-column[data-column="done"]'));
  await waitUntil(() => readText(dir, 'entities/task/plan-beds.md') !== PLAN_BEDS_TEXT);
  const compostBefore = readText(dir, 'entities/feature/compost.md');
  await page.locator('#bp-kanban-card-task-order-bins').dragTo(page.locator('.bp-kanban-column[data-column="doing"]'));
  await settle(page);
  const lockedStays = (await cardColumn(page, 'order-bins')) === 'todo' && readText(dir, 'entities/feature/compost.md') === compostBefore;
  return [
    check('board: columns in definition order with counts, "No status" first only when needed', columns === ':2,todo:2,doing:1,done:1', columns),
    check('board: entities with an empty field sit in "No status"', noStatus === 'sort-tools,mulch-the-paths', noStatus),
    check('board: an entity turned off by a condition is hidden', hidden),
    check('board: a switch-added card is marked and not draggable', locked.locked === true && locked.draggable === 'false' && !locked.move && locked.origin === '+ Compost corner', JSON.stringify(locked)),
    check('board: dragging a card changes exactly that key in the file', dropped && readText(dir, 'entities/task/buy-seeds.md') === seedsBefore.replace('status: todo', 'status: doing'), JSON.stringify(readText(dir, 'entities/task/buy-seeds.md'))),
    check('board: the drop keeps YAML comments, order and sections', readText(dir, 'entities/task/plan-beds.md') === PLAN_BEDS_TEXT.replace('status: doing #', 'status: done #'), JSON.stringify(readText(dir, 'entities/task/plan-beds.md'))),
    check('board: dropping a switch-added card changes nothing', lockedStays),
  ];
};

export const rollbackChecks = async (page, dir) => {
  const route = `**/api/projects/${FIXTURE_PROJECT_ID}/entities/task/fix-shed`;
  await page.route(route, (request) =>
    request.request().method() === 'PATCH' ? request.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'refused by the test' }) }) : request.continue(),
  );
  const before = readText(dir, 'entities/task/fix-shed.md');
  await page.locator('#bp-kanban-card-task-fix-shed').dragTo(page.locator('.bp-kanban-column[data-column="todo"]'));
  const error = await appears(page, '.bp-kanban-error');
  const message = (await page.textContent('.bp-kanban-error').catch(() => '')) ?? '';
  await settle(page);
  const column = await cardColumn(page, 'fix-shed');
  await page.unroute(route);
  await page.click('.bp-kanban-error button');
  return [
    check('board: a refused write rolls the card back and shows the error', error && message.includes('refused by the test') && column === 'done' && readText(dir, 'entities/task/fix-shed.md') === before, `${message} ${column}`),
  ];
};

export const keyboardChecks = async (page, dir) => {
  await page.focus('#bp-kanban-card-task-buy-seeds');
  await page.keyboard.press('m');
  const menu = await appears(page, '.bp-kanban-move-menu');
  const initial = await page.evaluate(() => document.activeElement?.getAttribute('data-column'));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const moved = await waitUntil(() => (readText(dir, 'entities/task/buy-seeds.md') ?? '').includes('status: done'));
  await settle(page);
  const focused = await page.evaluate(() => document.activeElement?.id);
  return [
    check('board: "Move to" on the focused card (M, arrows, Enter) moves it', menu && initial === 'doing' && moved, String(initial)),
    check('board: the moved card keeps the focus', focused === 'bp-kanban-card-task-buy-seeds', String(focused)),
  ];
};

export const selectionChecks = async (page) => {
  await page.click('#bp-kanban-card-task-fix-shed h4');
  const details = await page
    .waitForFunction(() => document.querySelector('#bp-details:not([hidden]) h2')?.textContent === 'Fix the shed door', null, { timeout: WAIT_MS })
    .then(() => true, () => false);
  const selected = await page.getAttribute('#bp-kanban-card-task-fix-shed', 'aria-selected');
  await page.dblclick('#bp-kanban-card-task-fix-shed h4');
  const opened = await waitForPage(page, 'task/fix-shed');
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  await page.focus('#bp-kanban-card-task-fix-shed');
  await page.keyboard.press('Enter');
  const byEnter = await waitForPage(page, 'task/fix-shed');
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  return [
    check('board: a click selects the card and opens the details panel', details && selected === 'true'),
    check('board: double click and Enter open the entity page', opened && byEnter),
  ];
};

export const columnCreateChecks = async (page, dir) => {
  await page.click('.bp-kanban-column[data-column="done"] .bp-kanban-new');
  await page.waitForSelector(DIALOG);
  const preset = await page.inputValue(`${DIALOG} [data-field="status"] select`);
  await page.fill(`${DIALOG} [data-field="title"] input`, 'Clean the pond');
  await page.click(`${DIALOG} .bp-editor-save`);
  const selected = await appears(page, '#bp-kanban-card-task-clean-the-pond[aria-selected="true"]');
  const column = await cardColumn(page, 'clean-the-pond');
  return [
    check('board: "New" in a column presets its status and selects the new card', preset === 'done' && selected && column === 'done' && (readText(dir, 'entities/task/clean-the-pond.md') ?? '').includes('status: done'), `${preset} ${column}`),
  ];
};
