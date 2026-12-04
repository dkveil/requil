import { openApp, pageParam, pageTitle, selectRow, settle, waitForNoPage, waitForPage } from './page-helpers.mjs';

const PREVIEW_WAIT_MS = 700;

const check = (label, ok, detail = '') => ({ label, ok, detail });

const markdownChecks = async (page, base) => {
  await openApp(page, `${base}/?project=docs-core&theme=light`);
  await selectRow(page, 'note', 'loan-rules');
  const read = await page.evaluate(() => {
    const body = document.querySelector('.bp-list-details .bp-md');
    const link = body?.querySelector('a[href^="https://"]');
    return {
      heading: body?.querySelector('h2')?.textContent ?? '',
      strong: body?.querySelector('strong')?.textContent ?? '',
      code: body?.querySelector('p code, li code')?.textContent ?? '',
      fenced: body?.querySelector('pre code')?.textContent ?? '',
      rows: body?.querySelectorAll('table tbody tr').length ?? 0,
      quote: body?.querySelector('blockquote')?.textContent?.trim() ?? '',
      tasks: [...(body?.querySelectorAll('.bp-md-task') ?? [])].map((task) => task.getAttribute('data-task')).join(','),
      linkTarget: link?.getAttribute('target') ?? '',
      linkRel: link?.getAttribute('rel') ?? '',
      wikilinks: [...(body?.querySelectorAll('.bp-wikilink') ?? [])].map((item) => item.textContent).join('|'),
      scripts: document.querySelectorAll('.bp-list-details script').length,
      handlers: document.querySelectorAll('.bp-list-details [onerror]').length,
      injected: window.__docsCoreInjected === true,
    };
  });
  return [
    check('markdown: headings, emphasis, inline and fenced code render', read.heading === 'Due dates' && read.strong === 'three weeks' && read.code === 'inline code' && read.fenced.includes('loan.days = 21'), JSON.stringify(read)),
    check('markdown: tables, block quotes and task items render', read.rows === 2 && read.quote === 'Readers asked for a grace day.' && read.tasks === 'done,open', JSON.stringify(read)),
    check('markdown: external links open in a new tab with noopener', read.linkTarget === '_blank' && read.linkRel.includes('noopener'), JSON.stringify(read)),
    check('markdown: wikilinks keep working inside Markdown', read.wikilinks === 'lending|Reminder channel|Fines|Reminders', read.wikilinks),
    check('markdown: a script tag and an onerror attribute do not reach the DOM', !read.scripts && !read.handlers && !read.injected, JSON.stringify(read)),
  ];
};

const listPageChecks = async (page) => {
  await page.dblclick('#bp-list-row-note-loan-rules');
  const opened = await waitForPage(page, 'note/loan-rules');
  const title = await pageTitle(page);
  const param = pageParam(page);
  await page.keyboard.press('Escape');
  const closed = await waitForNoPage(page);
  const paramAfterClose = pageParam(page);
  await page.focus('#bp-list-row-decision-reminder-channel');
  await page.keyboard.press('Enter');
  const byEnter = await waitForPage(page, 'decision/reminder-channel');
  const properties = await page.evaluate(() => [...document.querySelectorAll('.bp-page-property')].map((row) => `${row.querySelector('dt')?.textContent}:${row.querySelector('dd')?.textContent}`).join('|'));
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  return [
    check('page: double click on a list row opens it', opened && title === 'Loan rules' && param === 'note/loan-rules', `${title} ${param}`),
    check('page: Escape closes it and drops the page from the URL', closed && paramAfterClose == null, String(paramAfterClose)),
    check('page: Enter on a list row opens it', byEnter),
    check('page: properties show enums as tags and refs as links', properties.includes('Status:Decided') && properties.includes('Features:RemindersLoans') && properties.includes('Concept:Lending') && properties.includes('Stage:First loans'), properties),
  ];
};

const detailsPageChecks = async (page) => {
  await selectRow(page, 'decision', 'reminder-channel');
  await page.click('.bp-list-details .bp-wikilink[data-target="feature/reminders"]');
  await page.waitForSelector('#bp-details .bp-details-page');
  const panelRelations = await page.evaluate(() => document.querySelector('#bp-details .bp-relations')?.textContent ?? '');
  await page.click('#bp-details .bp-details-page');
  const fromDetails = await waitForPage(page, 'feature/reminders');
  const relations = await page.evaluate(() => [...document.querySelectorAll('.bp-page-relations .bp-go')].map((button) => button.textContent).join('|'));
  await page.locator('.bp-page-relations .bp-go', { hasText: 'Reminder channel' }).first().click();
  const navigated = await waitForPage(page, 'decision/reminder-channel');
  const navigatedParam = pageParam(page);
  await page.goBack();
  const back = await waitForPage(page, 'feature/reminders');
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  return [
    check('details: a feature shows the documents that point at it', panelRelations.includes('Reminder channel') && panelRelations.includes('Loan rules'), panelRelations),
    check('page: opens from the details panel button', fromDetails),
    check('page: relations are the backlinks of the page', relations.includes('Reminder channel') && relations.includes('Loan rules') && relations.includes('Lending'), relations),
    check('page: a link navigates page to page and updates the URL', navigated && navigatedParam === 'decision/reminder-channel', String(navigatedParam)),
    check('page: browser back returns to the previous page', back),
  ];
};

const urlChecks = async (page, base) => {
  await openApp(page, `${base}/?project=docs-core&page=decision/reminder-channel&theme=light`);
  const byUrl = await waitForPage(page, 'decision/reminder-channel');
  const wikilink = page.locator('.bp-page .bp-page-prose .bp-wikilink[data-target="feature/reminders"]').first();
  await wikilink.hover();
  await page.waitForTimeout(PREVIEW_WAIT_MS);
  const preview = await page.evaluate(() => document.querySelector('.bp-link-preview')?.textContent ?? '');
  await page.mouse.move(5, 500);
  await settle(page);
  const hidden = await page.evaluate(() => !document.querySelector('.bp-link-preview'));
  await page.locator('.bp-page .bp-page-prose .bp-wikilink[data-target="@concept/lending"]').first().click();
  const leftPage = await waitForNoPage(page);
  const concept = await page
    .waitForFunction(() => document.querySelector('[data-bp-concept="lending"] .bp-concept-expand')?.getAttribute('aria-expanded') === 'true', null, { timeout: 5000 })
    .then(() => true, () => false);
  return [
    check('page: opens by URL', byUrl),
    check('hover preview: kind, title and summary after a short delay', preview.includes('Feature') && preview.includes('Reminders') && preview.includes('a feature of the library app'), preview),
    check('hover preview: disappears on leave', hidden),
    check('page: a concept link closes the page and reveals the concept in the panel', leftPage && concept),
  ];
};

const paletteChecks = async (page) => {
  await page.keyboard.press('Control+k');
  await page.waitForSelector('.bp-palette-input');
  await page.fill('.bp-palette-input', 'loan-rules');
  await page.keyboard.press('Shift+Enter');
  const opened = await waitForPage(page, 'note/loan-rules');
  await page.keyboard.press('Escape');
  await waitForNoPage(page);
  return [check('page: Shift+Enter in the command palette opens a page', opened)];
};

const darkChecks = async (page, base) => {
  await openApp(page, `${base}/?project=docs-core&page=note/loan-rules&theme=dark`);
  const opened = await waitForPage(page, 'note/loan-rules');
  const colors = await page.evaluate(() => ({ layer: getComputedStyle(document.querySelector('.bp-page-layer')).backgroundColor, scheme: document.documentElement.getAttribute('data-bp-scheme') }));
  return [check('page: renders in the dark scheme', opened && colors.scheme === 'dark' && colors.layer !== 'rgb(250, 250, 250)', JSON.stringify(colors))];
};

export const browserChecks = async (page, base) => [
  ...(await markdownChecks(page, base)),
  ...(await listPageChecks(page)),
  ...(await detailsPageChecks(page)),
  ...(await urlChecks(page, base)),
  ...(await paletteChecks(page)),
  ...(await darkChecks(page, base)),
];
