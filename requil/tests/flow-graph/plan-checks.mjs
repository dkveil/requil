import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { reload, settle } from '../tree-focus/page-helpers.mjs';
import { FIXTURE_VIEW_ID } from './fixture-project.mjs';

const TIMEOUT_MS = 10000;
const POLL_MS = 100;
const EVIDENCE_FILE = 'src/admin/panel.tsx';
const node = (id) => `#bp-flows-layer .bp-node[data-node="${id}"]`;
const row = (id) => `#bp-flow-index .bp-index-row:has([data-bp-entry="${id}"])`;
const stageRow = (concept, stage) => `#bp-flow-legend [data-bp-plan-concept="${concept}"] li[data-bp-stage="${stage}"]`;

const cli = (...args) => spawnSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), ...args], { cwd: TOOL_ROOT, encoding: 'utf8' });

const waitFor = async (read) => {
  const started = Date.now();
  while (Date.now() - started < TIMEOUT_MS) {
    if (await read()) return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  return false;
};

const markBuilt = async (projectDir, id) => {
  const path = join(projectDir, `entities/step/${id}.md`);
  const text = await readFile(path, 'utf8');
  const end = text.indexOf('\n---', 4);
  await writeFile(path, `${text.slice(0, end)}\nstate: built\nevidence:\n  - { file: ${EVIDENCE_FILE}, commit: 1a2b3c4 }${text.slice(end)}`, 'utf8');
};

const cliChecks = async (projectDir) => {
  const conceptFile = join(projectDir, 'concepts/admin-area.yaml');
  const before = await readFile(conceptFile, 'utf8');
  const dry = cli('concept', 'area', projectDir, 'step/catalog', '--concept', 'admin-area', '--new-stage', 'Sprint 2', '--dry-run');
  const unchanged = (await readFile(conceptFile, 'utf8')) === before;
  const refused = cli('concept', 'area', projectDir, 'step/catalog', '--concept', 'nope');
  const written = cli('concept', 'area', projectDir, 'step/catalog', '--concept', 'admin-area', '--new-stage', 'Sprint 2');
  const after = await readFile(conceptFile, 'utf8');
  return [
    {
      label: 'concept area CLI: --dry-run prints the plan and writes nothing',
      ok: dry.status === 0 && dry.stdout.includes('- Steps in the area: 3') && dry.stdout.includes('- Switch: new toggle/catalog') && unchanged,
      detail: `${dry.status} ${dry.stdout}${dry.stderr}`,
    },
    { label: 'concept area CLI: a refusal exits 1 with the reason', ok: refused.status === 1 && refused.stderr.includes('There is no concept "nope"'), detail: `${refused.status} ${refused.stderr}` },
    {
      label: 'concept area CLI: the write adds the switch to a new stage',
      ok: written.status === 0 && after.includes('sprint-2') && (await readFile(join(projectDir, 'entities/step/catalog.md'), 'utf8')).includes('when: catalog'),
      detail: `${written.status} ${written.stdout}${written.stderr}`,
    },
  ];
};

const markChecks = async (page) => {
  const badge = await page.textContent(`${node('admin')} .bp-plan-badge`).catch(() => null);
  const inherited = await page.getAttribute(node('audit'), 'data-bp-plan').catch(() => null);
  const inheritedBadge = await page.$(`${node('audit')} .bp-plan-badge`);
  const builtTitle = await page.getAttribute(`${node('admin')} .bp-built-mark`, 'title').catch(() => null);
  const rowBuilt = await page.$(`${row('admin')} .bp-built-mark`);
  const rowStage = await page.textContent(`${row('admin')} .bp-plan-stage`).catch(() => null);
  const firstStage = await page.textContent(`${stageRow('admin-area', 'sprint-1')} small`).catch(() => null);
  const secondStage = await page.textContent(`${stageRow('admin-area', 'sprint-2')} small`).catch(() => null);
  const isStageBuilt = await page.getAttribute(stageRow('admin-area', 'sprint-1'), 'data-bp-built').catch(() => null);
  return [
    { label: 'plan marks: an area start shows its stage badge', ok: badge === 'Sprint 1', detail: String(badge) },
    { label: 'plan marks: a node inside the area only has the accent', ok: inherited === 'inherited' && !inheritedBadge, detail: String(inherited) },
    { label: 'built: the node mark has a tooltip from the evidence', ok: !!builtTitle && builtTitle.startsWith('Built') && builtTitle.includes(`${EVIDENCE_FILE} @ 1a2b3c4`), detail: String(builtTitle) },
    { label: 'built and plan: the index row shows the check and the stage', ok: !!rowBuilt && rowStage === 'Sprint 1', detail: String(rowStage) },
    { label: 'legend: nodes and built nodes per stage', ok: firstStage === '3/3' && secondStage === '0/3' && isStageBuilt === 'true', detail: `${firstStage} ${secondStage} ${isStageBuilt}` },
  ];
};

const toggleChecks = async (page) => {
  await page.click('#bp-toggle-plans');
  await settle(page);
  const hiddenBadges = (await page.$$('#bp-flows-layer .bp-plan-badge')).length;
  await page.click('#bp-toggle-unbuilt');
  await settle(page);
  const dimmed = await page.evaluate((selectors) => selectors.map((selector) => document.querySelector(selector)?.hasAttribute('data-bp-unbuilt')), [node('catalog'), node('admin')]);
  await reload(page);
  const persisted = { plans: await page.isChecked('#bp-toggle-plans'), unbuilt: await page.isChecked('#bp-toggle-unbuilt') };
  await page.click('#bp-toggle-plans');
  await page.click('#bp-toggle-unbuilt');
  await settle(page);
  const restored = (await page.$$('#bp-flows-layer .bp-plan-badge')).length;
  await page.click('#bp-toggle-only-built');
  await settle(page);
  const strict = await page.evaluate(
    ({ built, unbuilt, builtRow, unbuiltRow }) => ({
      builtShown: !!document.querySelector(built),
      unbuiltShown: !!document.querySelector(unbuilt),
      builtRow: !!document.querySelector(builtRow),
      unbuiltRow: !!document.querySelector(unbuiltRow),
      dimLocked: document.querySelector('#bp-toggle-unbuilt')?.disabled === true,
    }),
    { built: node('admin'), unbuilt: node('catalog'), builtRow: row('admin'), unbuiltRow: row('catalog') },
  );
  await page.click('#bp-toggle-only-built');
  await settle(page);
  const isBack = !!(await page.$(node('catalog')));
  return [
    {
      label: 'toggle: only what is built removes unbuilt nodes from the diagram and the index',
      ok: strict.builtShown && !strict.unbuiltShown && strict.builtRow && !strict.unbuiltRow && strict.dimLocked && isBack,
      detail: `${JSON.stringify(strict)} ${isBack}`,
    },
    { label: 'toggle: plan marks off removes the badges', ok: hiddenBadges === 0 && restored > 0, detail: `${hiddenBadges} ${restored}` },
    { label: 'toggle: dim what is not built marks only unbuilt nodes', ok: dimmed[0] === true && dimmed[1] === false, detail: JSON.stringify(dimmed) },
    { label: 'toggle: both survive a reload', ok: !persisted.plans && persisted.unbuilt, detail: JSON.stringify(persisted) },
  ];
};

const stageChoiceChecks = async (page) => {
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: { 'admin-area': 'sprint-1' } }));
  await settle(page);
  const state = await page.evaluate(
    ({ first, second, catalog, admin }) => ({
      current: document.querySelector(first)?.hasAttribute('data-bp-current'),
      later: document.querySelector(second)?.hasAttribute('data-bp-later'),
      catalogShown: !!document.querySelector(catalog),
      adminShown: !!document.querySelector(admin),
    }),
    { first: stageRow('admin-area', 'sprint-1'), second: stageRow('admin-area', 'sprint-2'), catalog: node('catalog'), admin: node('admin') },
  );
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: {} }));
  await settle(page);
  return [{ label: 'map after a stage: later stages leave the map and read as later in the legend', ok: state.current && state.later && !state.catalogShown && state.adminShown, detail: JSON.stringify(state) }];
};

export const planChecks = async (page, projectDir) => {
  const cliResults = await cliChecks(projectDir);
  for (const id of ['admin', 'audit', 'to-orders-admin']) await markBuilt(projectDir, id);
  await reload(page);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, legendOpen: true }), FIXTURE_VIEW_ID);
  await page.waitForSelector(`${node('admin')} .bp-built-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  await waitFor(async () => !!(await page.$(stageRow('admin-area', 'sprint-2'))));
  return [...cliResults, ...(await markChecks(page)), ...(await stageChoiceChecks(page)), ...(await toggleChecks(page))];
};
