const OPEN_TIMEOUT_MS = 30000;
const STEP_TIMEOUT_MS = 5000;
const PROJECT = 'product-model';
const LIST_VIEW = 'katalog';
const LIST_ROW = 'organizations';
const NO_MATCH_TEXT = 'zzzz-no-results';

const settle = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

const expectSelector = async (page, selector, problems, label) => {
  const found = await page.waitForSelector(selector, { timeout: STEP_TIMEOUT_MS }).then(
    () => true,
    () => false,
  );
  if (!found) problems.push(label);
  return found;
};

const expectGone = async (page, selector, problems, label) => {
  const gone = await page.waitForSelector(selector, { state: 'detached', timeout: STEP_TIMEOUT_MS }).then(
    () => true,
    () => false,
  );
  if (!gone) problems.push(label);
};

const checkPalette = async (page, problems) => {
  await page.locator(`.bp-list-table tbody tr[data-id="${LIST_ROW}"]`).focus();
  await page.keyboard.press('Control+k');
  if (!(await expectSelector(page, '.bp-palette', problems, 'Ctrl+K does not open the palette'))) return;
  const focused = await page.evaluate(() => document.activeElement?.classList.contains('bp-palette-input'));
  if (!focused) problems.push('focus does not reach the palette input');
  const groups = await page.$$eval('.bp-palette-group h3', (headings) => headings.map((heading) => heading.textContent ?? ''));
  if (!groups.some((title) => title.startsWith('Views')) || !groups.some((title) => title.startsWith('Commands'))) problems.push(`palette groups without a query: ${groups.join(', ')}`);
  await page.keyboard.type(LIST_ROW);
  await expectSelector(page, `[data-bp-palette-item^="entity:"]`, problems, `the palette does not find entity ${LIST_ROW}`);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  const active = await page.$eval('.bp-palette-option[aria-selected=true]', (option) => option.dataset.bpPaletteItem ?? '').catch(() => '');
  if (!active.startsWith('entity:')) problems.push(`active result after the arrow keys: ${active || 'none'}`);
  await page.keyboard.press('Escape');
  await expectGone(page, '.bp-palette', problems, 'Escape does not close the palette');
  const restored = await page.evaluate((id) => document.activeElement?.getAttribute('data-id') === id, LIST_ROW);
  if (!restored) problems.push('focus does not return to the row after the palette closes');
  await page.keyboard.press('/');
  await expectSelector(page, '.bp-palette', problems, '"/" does not open the palette');
  await page.keyboard.type(LIST_ROW);
  await page.keyboard.press('Enter');
  await expectGone(page, '.bp-palette', problems, 'Enter does not close the palette');
};

const checkShortcuts = async (page, problems) => {
  await page.locator('.bp-list-search').focus();
  await page.keyboard.press('?');
  const typed = await page.$eval('.bp-list-search', (input) => input.value);
  if (await page.$('.bp-shortcuts')) problems.push('"?" in a text field opens the shortcuts');
  if (typed !== '?') problems.push('"?" does not reach the text field');
  await page.fill('.bp-list-search', '');
  await page.locator(`.bp-list-table tbody tr[data-id="${LIST_ROW}"]`).focus();
  await page.keyboard.press('?');
  if (!(await expectSelector(page, '.bp-shortcuts', problems, '"?" does not open the shortcut list'))) return;
  await page.keyboard.press('Escape');
  await expectGone(page, '.bp-shortcuts', problems, 'Escape does not close the shortcut list');
};

const checkListFilters = async (page, problems) => {
  await page.selectOption('.bp-list-filter select >> nth=0', { index: 1 });
  await expectSelector(page, '.bp-list-filter-active', problems, 'active filter not highlighted');
  await expectSelector(page, '.bp-list-toolbar .bp-list-clear', problems, 'no "clear filters" button');
  await page.fill('.bp-list-search', NO_MATCH_TEXT);
  if (await expectSelector(page, '.bp-list-empty .bp-list-clear', problems, 'empty result without the "clear filters" action')) await page.click('.bp-list-empty .bp-list-clear');
  await settle(page);
  const after = await page.evaluate(() => ({
    active: document.querySelectorAll('.bp-list-filter-active').length,
    search: document.querySelector('.bp-list-search')?.value ?? '',
    rows: document.querySelectorAll('.bp-list-table tbody tr').length,
  }));
  if (after.active || after.search || !after.rows) problems.push(`after "clear filters": active ${after.active}, search "${after.search}", rows ${after.rows}`);
};

const checkRowKeys = async (page, problems) => {
  await page.click(`.bp-list-table tbody tr[data-id="${LIST_ROW}"]`);
  await settle(page);
  const rows = await page.$$eval('.bp-list-table tbody tr', (items) => items.map((item) => item.dataset.id));
  const expected = rows[rows.indexOf(LIST_ROW) + 1];
  await page.keyboard.press('j');
  await settle(page);
  const selected = await page.$eval('.bp-list-table tbody tr[aria-selected=true]', (row) => row.dataset.id).catch(() => null);
  if (selected !== expected) problems.push(`J selects ${selected}, expected ${expected}`);
  const address = await page.$eval('.bp-list-copy', (button) => button.title).catch(() => '');
  if (!address.includes('/')) problems.push(`copy button without a kind/id address: "${address}"`);
};

export const checkShellUi = async (page, errors) => {
  const before = errors.length;
  const problems = [];
  await page.evaluate((id) => window.blueprint.openProject(id), PROJECT);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, views: { [view]: {} } }), LIST_VIEW);
  await page.waitForSelector(`.bp-list-table tbody tr[data-id="${LIST_ROW}"]`, { timeout: OPEN_TIMEOUT_MS });
  await checkListFilters(page, problems);
  await checkRowKeys(page, problems);
  await checkShortcuts(page, problems);
  await checkPalette(page, problems);
  problems.push(...errors.slice(before));
  console.log(`${problems.length ? 'FAIL' : 'OK  '} shell: palette, shortcuts, list filters${problems.length ? `; ${problems.join('; ')}` : ''}`);
  return problems.length;
};
