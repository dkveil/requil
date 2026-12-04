const OPEN_TIMEOUT_MS = 30000;

export const settle = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

export const openApp = async (page, url) => {
  await page.goto(url);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await settle(page);
};

export const pageParam = (page) => new URL(page.url()).searchParams.get('page');

export const pageTitle = (page) => page.evaluate(() => document.querySelector('.bp-page-layer .bp-page-title')?.textContent ?? null);

export const waitForPage = (page, address) =>
  page.waitForFunction((wanted) => document.querySelector('.bp-page-layer')?.getAttribute('data-page') === wanted, address, { timeout: 5000 }).then(
    () => true,
    () => false,
  );

export const waitForNoPage = (page) =>
  page.waitForFunction(() => !document.querySelector('.bp-page-layer'), null, { timeout: 5000 }).then(
    () => true,
    () => false,
  );

export const selectRow = async (page, kind, id) => {
  const row = page.locator(`#bp-list-row-${kind}-${id}`);
  if ((await row.getAttribute('aria-selected')) !== 'true') await row.click();
  await page.waitForSelector(`.bp-list-details[data-id="${id}"]`);
};
