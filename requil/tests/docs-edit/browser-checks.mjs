import { join } from 'node:path';

import { SCREENSHOTS_DIR } from '../support/paths.mjs';
import { openApp, settle, waitForNoPage, waitForPage } from '../docs-core/page-helpers.mjs';
import { BOARD_VIEW_ID, FIXTURE_PROJECT_ID } from './fixture-project.mjs';
import { boardChecks, columnCreateChecks, keyboardChecks, rollbackChecks, selectionChecks } from './board-checks.mjs';
import { appears, check, DIALOG, disappears, LINK_MENU, linkOptions, readText } from './browser-helpers.mjs';

const createFromList = async (page, base, dir) => {
  await openApp(page, `${base}/?project=${FIXTURE_PROJECT_ID}&theme=light`);
  await page.click('.bp-list-toolbar .bp-new-entity');
  const menu = await appears(page, '.bp-menu [role=menuitem][data-kind="task"]');
  await page.click('.bp-menu [role=menuitem][data-kind="task"]');
  await page.waitForSelector(DIALOG);
  const focused = await page.evaluate(() => document.activeElement?.closest('[data-field]')?.getAttribute('data-field') ?? null);
  await page.click(`${DIALOG} .bp-editor-save`);
  const required = await page.textContent(`${DIALOG} [data-field="title"] small`).catch(() => '');
  await page.fill(`${DIALOG} [data-field="title"] input`, 'Mulch the paths');
  await page.click(`${DIALOG} .bp-editor-save`);
  const selected = await appears(page, '#bp-list-row-task-mulch-the-paths[aria-selected="true"]');
  const closed = await disappears(page, DIALOG);
  return [
    check('create from the list: a kind menu, the form opens with the required field focused', menu && focused === 'title', String(focused)),
    check('create from the list: an empty required field is reported in the form', required === 'This field is required.', String(required)),
    check('create from the list: the dialog closes and the list selects the new row', selected && closed),
    check('create from the list: the file is written', readText(dir, 'entities/task/mulch-the-paths.md') === '---\nid: mulch-the-paths\ntitle: Mulch the paths\n---\n', JSON.stringify(readText(dir, 'entities/task/mulch-the-paths.md'))),
  ];
};

const openPaletteNew = async (page, kind) => {
  await page.keyboard.press('Control+k');
  await page.waitForSelector('.bp-palette-input');
  await page.fill('.bp-palette-input', `new ${kind}`);
  await page.click(`[data-bp-palette-item="command:new:${kind}"]`);
  await page.waitForSelector(DIALOG);
};

const createFromPalette = async (page, dir) => {
  await openPaletteNew(page, 'note');
  const title = await page.textContent(`${DIALOG} h2`);
  await page.fill(`${DIALOG} [data-field="title"] input`, 'Seed swap');
  await page.fill(`${DIALOG} [data-field="content"] textarea`, 'Bring spare seeds.');
  await page.click(`${DIALOG} .bp-editor-save`);
  const selected = await appears(page, '#bp-list-row-note-seed-swap[aria-selected="true"]');
  return [
    check('create from the palette: "New Note…" opens the form and the list selects the new note', title === 'New Note' && selected, String(title)),
    check('create from the palette: the body field kind writes its body', readText(dir, 'entities/note/seed-swap.md') === '---\nid: seed-swap\ntitle: Seed swap\n---\n\nBring spare seeds.\n', JSON.stringify(readText(dir, 'entities/note/seed-swap.md'))),
  ];
};

const autocompleteChecks = async (page) => {
  await openPaletteNew(page, 'note');
  const area = `${DIALOG} [data-field="content"] textarea`;
  await page.click(area);
  await page.keyboard.type('See [[');
  const opened = await appears(page, LINK_MENU);
  const all = await linkOptions(page);
  await page.keyboard.type('buy seeds');
  const filtered = await linkOptions(page);
  await page.keyboard.press('Enter');
  const entityValue = await page.inputValue(area);
  const closedAfterInsert = await disappears(page, LINK_MENU);
  await page.keyboard.type(' and [[compost');
  const featureOptions = await linkOptions(page);
  await page.keyboard.press('Tab');
  const featureValue = await page.inputValue(area);
  await page.keyboard.type(' [[fix');
  await appears(page, LINK_MENU);
  await page.keyboard.press('Enter');
  const beforeUndo = await page.inputValue(area);
  await page.keyboard.press('Control+z');
  const afterUndo = await page.inputValue(area);
  await page.keyboard.type(' [[');
  const reopened = await appears(page, LINK_MENU);
  await page.keyboard.press('Escape');
  const escaped = await disappears(page, LINK_MENU);
  const dialogKept = !!(await page.$(DIALOG));
  const escapedValue = await page.inputValue(area);
  await page.keyboard.type('x');
  const staysClosed = !(await page.$(LINK_MENU));
  await page.fill(`${DIALOG} [data-field="title"] input`, '');
  await page.click(`${DIALOG} [data-field="title"] input`);
  await page.keyboard.type('[[');
  const singleLine = await appears(page, LINK_MENU);
  await page.keyboard.press('Escape');
  await page.click(`${DIALOG} footer button:not(.bp-editor-save)`);
  await disappears(page, DIALOG);
  return [
    check('autocomplete: [[ opens the popup with entities, features, concepts grouped', opened && all.includes('task/buy-seeds') && all.includes('@feature/compost') && all.includes('note/first-meeting'), all.join(',')),
    check('autocomplete: every typed word must match', JSON.stringify(filtered) === '["task/buy-seeds"]', filtered.join(',')),
    check('autocomplete: Enter inserts the full entity link and closes', entityValue === 'See [[task/buy-seeds]]' && closedAfterInsert, entityValue),
    check('autocomplete: Tab inserts a feature link', featureOptions[0] === '@feature/compost' && featureValue === 'See [[task/buy-seeds]] and [[@feature/compost]]', `${featureOptions.join(',')} ${featureValue}`),
    check('autocomplete: undo takes the insertion back', beforeUndo.endsWith('[[task/fix-shed]]') && afterUndo.endsWith(' [[fix'), `${beforeUndo} | ${afterUndo}`),
    check('autocomplete: Escape closes, keeps the text and the dialog', reopened && escaped && dialogKept && escapedValue.endsWith(' [[') && staysClosed, escapedValue),
    check('autocomplete: works in a single line field too', singleLine),
  ];
};

const deleteChecks = async (page, base, dir) => {
  await openApp(page, `${base}/?project=${FIXTURE_PROJECT_ID}&page=task/plan-beds&theme=light`);
  await waitForPage(page, 'task/plan-beds');
  await page.click('.bp-page-delete');
  await page.waitForSelector('.bp-delete-dialog');
  const referrers = await page.evaluate(() => [...document.querySelectorAll('.bp-delete-referrers li')].map((item) => item.getAttribute('data-address')).join(','));
  const submit = await page.textContent('.bp-delete-dialog footer .bp-primary');
  await page.click('.bp-delete-dialog footer button:not(.bp-primary)');
  await disappears(page, '.bp-delete-dialog');
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'tasks' }));
  await page.click('#bp-list-row-task-sort-tools');
  await page.click('.bp-list-details .bp-list-delete');
  await page.waitForSelector('.bp-delete-dialog');
  const free = await page.textContent('.bp-delete-dialog .bp-delete-free').catch(() => '');
  await page.click('.bp-delete-dialog footer .bp-primary');
  const gone = await disappears(page, '#bp-list-row-task-sort-tools');
  return [
    check('delete: the page action names what still links to the entity', referrers === 'note/first-meeting' && submit === 'Delete anyway' && readText(dir, 'entities/task/plan-beds.md') != null, `${referrers} ${submit}`),
    check('delete: from the list details, an entity nobody links to is removed', free === 'Nothing links to it.' && gone && readText(dir, 'entities/task/sort-tools.md') == null, String(free)),
  ];
};

const darkChecks = async (page, base) => {
  await openApp(page, `${base}/?project=${FIXTURE_PROJECT_ID}&theme=dark`);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), BOARD_VIEW_ID);
  await page.waitForSelector('.bp-kanban-card');
  await settle(page);
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'docs-edit-board-dark.png') });
  const colors = await page.evaluate(() => ({
    scheme: document.documentElement.getAttribute('data-bp-scheme'),
    body: getComputedStyle(document.body).backgroundColor,
    column: getComputedStyle(document.querySelector('.bp-kanban-column')).backgroundColor,
    card: getComputedStyle(document.querySelector('.bp-kanban-card')).backgroundColor,
    border: getComputedStyle(document.querySelector('.bp-kanban-card')).borderTopWidth,
  }));
  return [
    check('board: dark scheme with filled columns and cards, no borders', colors.scheme === 'dark' && colors.column !== colors.body && colors.card !== colors.column && colors.border === '0px', JSON.stringify(colors)),
  ];
};

export const browserChecks = async (page, base, dir) => {
  const checks = [...(await createFromList(page, base, dir)), ...(await createFromPalette(page, dir)), ...(await autocompleteChecks(page))];
  checks.push(...(await boardChecks(page, dir)));
  await page.screenshot({ path: join(SCREENSHOTS_DIR, 'docs-edit-board-light.png') });
  checks.push(...(await rollbackChecks(page, dir)), ...(await keyboardChecks(page, dir)), ...(await selectionChecks(page)), ...(await columnCreateChecks(page, dir)));
  checks.push(...(await deleteChecks(page, base, dir)), ...(await darkChecks(page, base)));
  return checks;
};
