import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { settle } from '../tree-focus/page-helpers.mjs';

const TIMEOUT_MS = 10000;
const CONCEPT = 'admin-area';
const node = (id) => `#bp-flows-layer .bp-node[data-node="${id}"]`;
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;

const withKey = (text, key, value) => {
  const lines = text.split('\n');
  const end = lines.indexOf('---', 1);
  const kept = lines.filter((line, index) => !(index < end && line.startsWith(`${key}:`)));
  const close = kept.indexOf('---', 1);
  return [...kept.slice(0, close), `${key}: ${value}`, ...kept.slice(close)].join('\n');
};

const planFiles = async (projectDir, plans) => {
  const originals = [];
  for (const [id, value] of Object.entries(plans)) {
    const path = join(projectDir, `entities/step/${id}.md`);
    const text = await readFile(path, 'utf8');
    originals.push([path, text]);
    await writeFile(path, withKey(text, 'plannedBy', value), 'utf8');
  }
  return originals;
};

const readLift = (page) =>
  page.evaluate(
    ({ orders, panel, ordersRow }) => ({
      orders: !!document.querySelector(orders),
      panel: !!document.querySelector(panel),
      lifted: document.querySelector(ordersRow)?.getAttribute('data-bp-lifted'),
      mark: document.querySelector(`${ordersRow} .bp-lifted-mark`)?.getAttribute('title') ?? '',
      depth: parseFloat(document.querySelector(`${ordersRow} [data-bp-entry]`)?.style.paddingLeft ?? '0'),
      links: [...document.querySelectorAll('#bp-flows-layer .bp-link[data-to="orders"]')].map((link) => link.getAttribute('data-from')),
    }),
    { orders: node('orders'), panel: node('panel'), ordersRow: row('orders') },
  );

export const liftChecks = async (page, projectDir) => {
  await page.evaluate(() => window.blueprint.applyState({ conceptsOff: [], conceptStages: {}, currentOnly: false }));
  const originals = await planFiles(projectDir, { panel: CONCEPT, orders: `${CONCEPT}/sprint-1` });
  await page.waitForFunction((selector) => !!document.querySelector(selector), `${node('panel')}[data-bp-plan="start"]`, { timeout: TIMEOUT_MS }).catch(() => null);
  const before = await readLift(page);
  await page.evaluate((concept) => window.blueprint.applyState({ conceptStages: { [concept]: 'sprint-1' } }), CONCEPT);
  await settle(page);
  const after = await readLift(page);
  await page.click('#bp-toggle-only-built');
  await settle(page);
  const builtOnly = await readLift(page);
  await page.click('#bp-toggle-only-built');
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: {} }));
  for (const [path, text] of originals) await writeFile(path, text, 'utf8');
  await settle(page);
  return [
    { label: 'lift: before the stage choice the area hangs under its parent', ok: before.orders && before.panel && !before.lifted, detail: JSON.stringify(before) },
    {
      label: 'lift: map after the stage shows the area as a root without its later parent',
      ok: after.orders && !after.panel && after.lifted === 'true' && after.mark.includes('link') && after.depth <= before.depth,
      detail: JSON.stringify({ before, after }),
    },
    { label: 'lift: joined paths still draw the incoming links of a lifted area', ok: after.links.length > 0, detail: JSON.stringify(after.links) },
    { label: 'lift: only what is built still removes an unbuilt lifted area', ok: !builtOnly.orders, detail: JSON.stringify(builtOnly) },
  ];
};
