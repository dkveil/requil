import { DEMO_PROJECT_ID, extraProjectId, PLAIN_PROJECT } from './fixture-projects.mjs';
import { check, openProject, settle, waitFor } from './page-helpers.mjs';

const ZOOM_BUTTONS = ['#bp-zoom-out', '#bp-zoom-in', '#bp-zoom-reset', '#bp-zoom-fit'];

const readZoomBar = (page) =>
  page.evaluate(
    (selectors) =>
      selectors.map((selector) => {
        const button = document.querySelector(selector);
        return { text: button?.textContent ?? null, label: button?.getAttribute('aria-label') ?? null, icons: button?.querySelectorAll('svg').length ?? 0, title: button?.getAttribute('title') ?? null };
      }),
    ZOOM_BUTTONS,
  );

export const zoomBarChecks = async (page, url) => {
  await openProject(page, url, DEMO_PROJECT_ID, 'light');
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'board' }));
  await page.waitForSelector('#bp-zoom-fit');
  const buttons = await readZoomBar(page);
  const before = await page.$eval('#bp-zoom-value', (value) => value.getBoundingClientRect().width);
  await page.click('#bp-zoom-in');
  await settle(page);
  const after = await page.$eval('#bp-zoom-value', (value) => value.getBoundingClientRect().width);
  return [
    check('zoom bar has icons with accessible names', buttons.every((button) => button.icons === 1 && button.text === '' && button.label && button.label === button.title), JSON.stringify(buttons)),
    check('the zoom value keeps its width', before === after, `${before} -> ${after}`),
  ];
};

const openMenu = async (page) => {
  await page.click('.bp-project-switch');
  await page.waitForSelector('.bp-project-menu');
};

export const projectMenuChecks = async (page, url) => {
  await openProject(page, url, PLAIN_PROJECT.id, 'light');
  await openMenu(page);
  const layout = await page.evaluate(() => {
    const menu = document.querySelector('.bp-project-menu');
    const current = menu?.querySelector('.bp-project-current');
    return {
      current: current?.getAttribute('data-bp-project') ?? null,
      description: current?.querySelector('small')?.textContent ?? '',
      focused: document.activeElement === current,
      rows: menu?.querySelectorAll('.bp-project-row').length ?? 0,
      rowsWithText: [...(menu?.querySelectorAll('.bp-project-row') ?? [])].filter((row) => row.querySelector('small')).length,
      width: Math.round(menu?.getBoundingClientRect().width ?? 0),
      scrolls: menu ? menu.scrollWidth > menu.clientWidth : true,
      filter: !!menu?.querySelector('.bp-project-menu-filter'),
      actions: [...(menu?.querySelectorAll('[data-bp-action]') ?? [])].map((item) => item.getAttribute('data-bp-action')),
      radios: [...(menu?.querySelectorAll('[role=radiogroup] [role=radio]') ?? [])].map((radio) => radio.getAttribute('aria-label') ?? ''),
    };
  });
  await page.fill('.bp-project-menu-filter', 'extra project 3');
  const filtered = await page.$$eval('.bp-project-row', (rows) => rows.map((row) => row.getAttribute('data-bp-project')));
  await page.fill('.bp-project-menu-filter', '');
  await page.click('.bp-project-menu [data-bp-theme-option="dark"]');
  const dark = await waitFor(page, () => document.documentElement.getAttribute('data-bp-scheme') === 'dark');
  await page.keyboard.press('ArrowLeft');
  const light = await waitFor(page, () => document.documentElement.getAttribute('data-bp-theme') === 'minimal' && document.documentElement.getAttribute('data-bp-scheme') === 'light');
  const radioFocused = await page.evaluate(() => document.activeElement?.getAttribute('data-bp-theme-option'));
  const stillOpen = !!(await page.$('.bp-project-menu'));
  await page.keyboard.press('Escape');
  const closed = await waitFor(page, () => !document.querySelector('.bp-project-menu'));
  await openMenu(page);
  await page.click(`.bp-project-menu [data-bp-project="${extraProjectId(2)}"]`);
  const switched = await waitFor(page, (id) => window.blueprint?.projectId === id && !document.querySelector('.bp-project-menu'), extraProjectId(2));
  return [
    check('project menu: the current project first, with its description, focused', layout.current === PLAIN_PROJECT.id && layout.description.length > 0 && layout.focused, JSON.stringify(layout)),
    check('project menu: other projects as one line rows', layout.rows === 8 && layout.rowsWithText === 0, `${layout.rows} rows`),
    check('project menu: about 300 px wide, no sideways scroll', layout.width >= 280 && layout.width <= 320 && !layout.scrolls, `${layout.width}px`),
    check('project menu: search, findings, shortcuts and new project are there', ['new-project', 'search', 'findings', 'shortcuts'].every((action) => layout.actions.includes(action)), layout.actions.join(', ')),
    check('project menu: theme is one radiogroup with three labelled options', layout.radios.length === 3 && layout.radios.every(Boolean), layout.radios.join(', ')),
    check('project menu: the filter narrows the other projects', layout.filter && JSON.stringify(filtered) === JSON.stringify([extraProjectId(3)]), filtered.join(', ')),
    check('project menu: the segmented control switches the theme by click and arrow key', dark && light && radioFocused === 'light' && stillOpen, `${dark} ${light} ${radioFocused}`),
    check('project menu: Escape closes it', closed),
    check('project menu: picking a project switches and closes', switched),
  ];
};

const readLook = (page) =>
  page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-bp-theme'), scheme: document.documentElement.getAttribute('data-bp-scheme') }));

const THEME_LINKS = [
  { theme: 'dark', scheme: 'dark' },
  { theme: 'light', scheme: 'light' },
  { theme: 'system', scheme: 'light' },
  { theme: 'minimal', scheme: 'light' },
  { theme: 'minimal-dark', scheme: 'dark' },
  { theme: 'minimal-system', scheme: 'light' },
  { theme: 'classic', scheme: 'light' },
];

export const themeLinkChecks = async (page, url) => {
  const looks = [];
  for (const link of THEME_LINKS) {
    await openProject(page, url, DEMO_PROJECT_ID, link.theme);
    looks.push({ ...link, look: await readLook(page) });
  }
  const wrong = looks.filter(({ scheme, look }) => look.theme !== 'minimal' || look.scheme !== scheme);
  await page.evaluate(() => window.localStorage.setItem('blueprint.theme', 'minimal-dark'));
  await page.goto(`${url}/?project=${DEMO_PROJECT_ID}`);
  await page.waitForFunction(() => window.blueprint?.ready === true);
  const stored = await readLook(page);
  await page.evaluate(() => window.localStorage.removeItem('blueprint.theme'));
  return [
    check('?theme= accepts light, dark, system and the old minimal, minimal-dark, minimal-system and classic values', wrong.length === 0, JSON.stringify(wrong)),
    check('a stored old theme value is read as its new scheme', stored.theme === 'minimal' && stored.scheme === 'dark', JSON.stringify(stored)),
  ];
};
