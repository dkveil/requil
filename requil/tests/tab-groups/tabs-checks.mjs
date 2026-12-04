import { COMMENTED_VIEW, GROUPS_PROJECT, PLAIN_PROJECT } from './fixture-projects.mjs';
import { activeView, check, openProject, readView, settle, tabButtons, waitFor } from './page-helpers.mjs';

const plainTabHtml = (id, name, selected) => `<button role="tab" data-tab="${id}" aria-selected="${selected}">${name}</button>`;

const groupText = (page, group) => page.$eval(`#bp-tabs [data-bp-group="${group}"]`, (button) => button.textContent ?? '').catch(() => null);

const hasGroup = (page, group) => waitFor(page, (name) => !!document.querySelector(`#bp-tabs [data-bp-group="${name}"]`), group);

const hasNoGroup = (page, group) => waitFor(page, (name) => !document.querySelector(`#bp-tabs [data-bp-group="${name}"]`), group);

export const plainTabsChecks = async (page, url) => {
  const checks = [];
  for (const theme of ['classic', 'minimal-dark']) {
    await openProject(page, url, PLAIN_PROJECT.id, theme);
    const active = await activeView(page);
    const tabs = await tabButtons(page);
    const expected = PLAIN_PROJECT.views.map(([id, name]) => plainTabHtml(id, name, id === active));
    const actual = tabs.map((tab) => tab.html);
    checks.push(check(`[${theme}] a project without groups renders the same tab buttons`, JSON.stringify(actual) === JSON.stringify(expected), actual.join(' ')));
  }
  return checks;
};

const openTabMenu = async (page, selector) => {
  await page.click(selector, { button: 'right' });
  await page.waitForSelector('.bp-menu [data-bp-action="move-to-group"]');
};

const submitNameDialog = async (page, name) => {
  await page.fill('.bp-dialog input[data-autofocus]', name);
  await page.click('.bp-dialog footer .bp-primary');
};

export const moveToNewGroupChecks = async (page, url, projects) => {
  await openProject(page, url, PLAIN_PROJECT.id, 'minimal');
  await openTabMenu(page, '#bp-tabs [data-tab="guide"]');
  await page.click('[data-bp-action="move-to-group"]');
  await page.click('[data-bp-action="new-group"]');
  await submitNameDialog(page, 'Docs 2');
  const shown = await hasGroup(page, 'Docs 2');
  const text = await readView(projects, PLAIN_PROJECT.id, 'guide');
  const expected = COMMENTED_VIEW.replace('type: html # a free page\n', 'type: html # a free page\ntabGroup: Docs 2\n');
  return [
    check('move to a new group: the group tab appears', shown),
    check('move to a new group: tabGroup written after type, comments and key order kept', text === expected, JSON.stringify(text)),
  ];
};

export const groupListChecks = async (page, url) => {
  await openProject(page, url, GROUPS_PROJECT.id, 'minimal');
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'home' }));
  const order = (await tabButtons(page)).map((tab) => tab.group ?? tab.html.match(/data-tab="([^"]+)"/)?.[1]);
  await page.click('#bp-tabs [data-bp-group="Docs"]');
  await page.waitForSelector('.bp-tab-group-menu');
  const items = await page.$$eval('.bp-tab-group-menu [role=menuitemradio]', (buttons) => buttons.map((button) => button.querySelector('span')?.textContent ?? ''));
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-bp-view'));
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await settle(page);
  const opened = await activeView(page);
  const label = await groupText(page, 'Docs');
  const selected = await page.$eval('#bp-tabs [data-bp-group="Docs"]', (button) => button.getAttribute('aria-selected'));
  return [
    check('group tab sits where its first member is', JSON.stringify(order) === JSON.stringify(['home', 'Docs', 'faq']), order.join(', ')),
    check('group tab lists its members in bar order', JSON.stringify(items) === JSON.stringify(['Notes', 'Guide', 'Changes']), items.join(', ')),
    check('group menu: keyboard focus starts on the first item', focused === 'notes', String(focused)),
    check('group menu: arrow keys and Enter open a member', opened === 'guide', String(opened)),
    check('group tab reads "Group: View" and is the active tab', label === 'Docs: Guide' && selected === 'true', `${label} ${selected}`),
  ];
};

export const paletteChecks = async (page) => {
  await page.locator('#bp-tabs [data-tab="home"]').click();
  await page.keyboard.press('Control+k');
  await page.waitForSelector('.bp-palette');
  const views = await page.$$eval('[data-bp-palette-item^="view:"]', (items) => items.map((item) => item.getAttribute('data-bp-palette-item')));
  await page.keyboard.type('Changes');
  await page.waitForSelector('[data-bp-palette-item="view:changes"]');
  await page.keyboard.press('Enter');
  await settle(page);
  const opened = await activeView(page);
  const label = await groupText(page, 'Docs');
  const expected = ['view:home', 'view:notes', 'view:guide', 'view:changes', 'view:faq'];
  return [
    check('palette lists views in bar order', JSON.stringify(views) === JSON.stringify(expected), views.join(', ')),
    check('palette opens a grouped view and the group tab follows', opened === 'changes' && label === 'Docs: Changes', `${opened} ${label}`),
  ];
};

export const groupEditChecks = async (page, projects) => {
  await page.click('#bp-tabs [data-bp-group="Docs"]', { button: 'right' });
  await page.click('[data-bp-action="rename-group"]');
  await submitNameDialog(page, 'Handbook');
  const renamed = await hasGroup(page, 'Handbook');
  const files = await Promise.all(['notes', 'guide', 'changes'].map((id) => readView(projects, GROUPS_PROJECT.id, id)));
  const renamedFiles = files.every((text) => text.includes('tabGroup: Handbook\n') && !text.includes('Docs'));
  await page.click('#bp-tabs [data-bp-group="Handbook"]');
  await page.waitForSelector('.bp-tab-group-menu [data-bp-view="notes"]');
  await page.click('.bp-tab-group-menu [data-bp-view="notes"]', { button: 'right' });
  await page.click('[data-bp-action="move-to-group"]');
  await page.click('[data-bp-action="remove-from-group"]');
  const removed = await waitFor(page, () => !!document.querySelector('#bp-tabs [data-tab="notes"]'));
  const notes = await readView(projects, GROUPS_PROJECT.id, 'notes');
  await page.click('#bp-tabs [data-bp-group="Handbook"]', { button: 'right' });
  await page.click('[data-bp-action="ungroup"]');
  const ungrouped = await hasNoGroup(page, 'Handbook');
  const after = await Promise.all(['guide', 'changes'].map((id) => readView(projects, GROUPS_PROJECT.id, id)));
  return [
    check('rename group: the tab and every member file follow', renamed && renamedFiles, files.join(' | ')),
    check('remove from group: the view is a tab again and its file has no tabGroup', removed && notes === 'id: notes\nname: Notes\ntype: html\n', JSON.stringify(notes)),
    check('ungroup: no group tab and no tabGroup in the files', ungrouped && after[0] === COMMENTED_VIEW && after[1] === 'id: changes\nname: Changes\ntype: html\n', after.map((text) => JSON.stringify(text)).join(' | ')),
  ];
};
