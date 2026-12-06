import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { reload, settle } from '../tree-focus/page-helpers.mjs';
import { openPlanDialog, summaryText } from './area-checks.mjs';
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

const DIALOG = '.bp-dialog.bp-area-plan';

const cliChecks = async (page, projectDir) => {
  const conceptFile = join(projectDir, 'concepts/admin-area.yaml');
  const resetFile = join(projectDir, 'entities/step/reset.md');
  const before = await readFile(conceptFile, 'utf8');
  const dry = cli('concept', 'area', projectDir, 'step/reset', '--stage', 'sprint-1', '--dry-run');
  const unchanged = (await readFile(conceptFile, 'utf8')) === before && !(await readFile(resetFile, 'utf8')).includes('plannedBy');
  const refused = cli('concept', 'area', projectDir, 'step/reset', '--concept', 'nope');
  const noSwitchSet = cli('concept', 'area', projectDir, 'step/reset', '--set', 'name=x');
  const switchDry = cli('concept', 'area', projectDir, 'step/dashboard', '--switch', '--concept', 'admin-area', '--new-stage', 'Sprint 3', '--dry-run');
  const written = cli('concept', 'area', projectDir, 'step/reset', '--stage', 'sprint-1');
  const afterWrite = await readFile(resetFile, 'utf8');
  await reload(page);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view }), FIXTURE_VIEW_ID);
  await page.waitForSelector(row('reset'), { timeout: TIMEOUT_MS });
  await openPlanDialog(page, 'reset');
  const preselected = await page.isChecked(`${DIALOG} input[type="radio"][value="sprint-1"]`);
  const today = await summaryText(page, 'today');
  await page.click(`${DIALOG} [data-bp-action="remove-plan"]`);
  const removed = await waitFor(async () => !(await readFile(resetFile, 'utf8')).includes('plannedBy'));
  await page.waitForSelector(DIALOG, { state: 'detached', timeout: TIMEOUT_MS }).catch(() => null);
  const removeAgain = cli('concept', 'area', projectDir, 'step/reset', '--remove');
  return [
    {
      label: 'concept area CLI: --dry-run prints the plannedBy plan and writes nothing',
      ok: dry.status === 0 && dry.stdout.includes('- Steps in the area: 3') && dry.stdout.includes('plannedBy on step/reset: admin-area/sprint-1 (was: none)') && unchanged,
      detail: `${dry.status} ${dry.stdout}${dry.stderr}`,
    },
    { label: 'concept area CLI: a refusal exits 1 with the reason', ok: refused.status === 1 && refused.stderr.includes('There is no concept "nope"'), detail: `${refused.status} ${refused.stderr}` },
    { label: 'concept area CLI: --set needs --switch', ok: noSwitchSet.status === 1 && noSwitchSet.stderr.includes('--switch'), detail: noSwitchSet.stderr },
    { label: 'concept area CLI: --switch --dry-run plans a new switch', ok: switchDry.status === 0 && switchDry.stdout.includes('- Switch: new toggle/dashboard'), detail: `${switchDry.status} ${switchDry.stdout}${switchDry.stderr}` },
    { label: 'concept area CLI: the write sets plannedBy with the only concept', ok: written.status === 0 && afterWrite.includes('plannedBy: admin-area/sprint-1'), detail: `${written.status} ${written.stdout}${written.stderr}` },
    { label: 'plan dialog: an own plan is preselected and named in the summary', ok: preselected && today === 'Today: planned here as “Sprint 1” of “Admin area”.', detail: `${preselected} ${today}` },
    { label: 'plan dialog: Remove from the plan clears plannedBy', ok: removed },
    { label: 'concept area CLI: --remove without an own plan exits 1', ok: removeAgain.status === 1 && removeAgain.stderr.includes('no plan of its own'), detail: removeAgain.stderr },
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
  const read = () =>
    page.evaluate(
      ({ first, second, catalog, admin, catalogRow }) => ({
        current: document.querySelector(first)?.hasAttribute('data-bp-current'),
        later: document.querySelector(second)?.hasAttribute('data-bp-later'),
        catalogShown: !!document.querySelector(catalog),
        catalogRow: !!document.querySelector(catalogRow),
        adminShown: !!document.querySelector(admin),
      }),
      { first: stageRow('admin-area', 'sprint-1'), second: stageRow('admin-area', 'sprint-2'), catalog: node('catalog'), admin: node('admin'), catalogRow: row('catalog') },
    );
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: { 'admin-area': 'sprint-1' } }));
  await settle(page);
  const afterFirst = await read();
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: { 'admin-area': 'sprint-2' } }));
  await settle(page);
  const afterSecond = await read();
  await page.evaluate(() => window.blueprint.applyState({ conceptStages: {}, conceptsOff: ['admin-area'] }));
  await settle(page);
  const hidden = await read();
  await page.evaluate(() => window.blueprint.applyState({ conceptsOff: [] }));
  await settle(page);
  return [
    {
      label: 'map after a stage: a plannedBy area of a later stage leaves the diagram and the index',
      ok: afterFirst.current && afterFirst.later && !afterFirst.catalogShown && !afterFirst.catalogRow && afterFirst.adminShown,
      detail: JSON.stringify(afterFirst),
    },
    { label: 'map after a stage: the plannedBy area is back with its own stage chosen', ok: afterSecond.catalogShown && afterSecond.catalogRow, detail: JSON.stringify(afterSecond) },
    { label: 'hidden concept: a plannedBy area leaves the tree too', ok: !hidden.catalogShown && !hidden.catalogRow && !hidden.adminShown, detail: JSON.stringify(hidden) },
  ];
};

export const planChecks = async (page, projectDir) => {
  const cliResults = await cliChecks(page, projectDir);
  for (const id of ['admin', 'audit', 'to-orders-admin']) await markBuilt(projectDir, id);
  await reload(page);
  await page.evaluate((view) => window.blueprint.applyState({ activeView: view, legendOpen: true }), FIXTURE_VIEW_ID);
  await page.waitForSelector(`${node('admin')} .bp-built-mark`, { timeout: TIMEOUT_MS }).catch(() => null);
  await waitFor(async () => !!(await page.$(stageRow('admin-area', 'sprint-2'))));
  return [...cliResults, ...(await markChecks(page)), ...(await stageChoiceChecks(page)), ...(await toggleChecks(page))];
};
