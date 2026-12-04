import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { launchBrowser, openPage } from '../support/browser.mjs';
import { localProjectDir, SCREENSHOTS_DIR, skipWithoutLocalFixtures, TOOL_ROOT } from '../support/paths.mjs';
import { checkGraphPlacement, openGraphView, removeProjectUi } from './graph-placement.mjs';
import { MINIMAL_NODE_COUNT, MINIMAL_PROJECT_ID, MINIMAL_VIEWS, RULES_ONLY_FINDING } from './minimal-project.mjs';
import { checkPluginRulesInUi } from './plugin-rules-ui.mjs';
import { checkShellUi } from './shell-ui.mjs';
import { startViewsServer } from './views-server.mjs';

const OPEN_TIMEOUT_MS = 30000;
const MODES = ['compact', 'full'];
const PRODUCT_MODEL = { project: 'product-model', view: 'plan', nodes: 27 };
const SCREENSHOT = join(SCREENSHOTS_DIR, 'views', 'product-model-tree.png');
const GRAPH_SCREENSHOT = join(SCREENSHOTS_DIR, 'views', 'product-model-fundament.png');
const LAYOUT_OUT = process.env.BLUEPRINT_LAYOUT_OUT ?? '';
const LOCAL_FIXTURES = [localProjectDir(PRODUCT_MODEL.project)];

const CASES = [
  { project: MINIMAL_PROJECT_ID, view: MINIMAL_VIEWS.children, nodes: MINIMAL_NODE_COUNT },
  { project: MINIMAL_PROJECT_ID, view: MINIMAL_VIEWS.parent, nodes: MINIMAL_NODE_COUNT },
  PRODUCT_MODEL,
];

const readTree = () => {
  const container = document.querySelector('#bp-flows-layer > .bp-diagram, #bp-flows-layer > .bp-tree');
  const nodes = container ? [...container.querySelectorAll(':scope > [data-node]')] : [];
  return {
    container: container?.className ?? null,
    nodes: nodes.length,
    placed: nodes.filter((node) => node.style.top !== '').length,
    error: document.querySelector('[data-bp-view-error]')?.textContent ?? null,
  };
};

const openView = async (page, { project, view }, mode) => {
  await page.evaluate((id) => window.blueprint.openProject(id), project);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await page.evaluate(
    ({ id, cardMode }) => window.blueprint.applyState({ activeView: id, views: { [id]: { cardMode, indexOpen: true } } }),
    { id: view, cardMode: mode },
  );
  await page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
  return page.evaluate(readTree);
};

const checkCase = async (page, errors, testCase, mode) => {
  const before = errors.length;
  const tree = await openView(page, testCase, mode);
  const expectedClass = mode === 'compact' ? 'bp-diagram' : 'bp-tree';
  const problems = [
    ...(tree.error ? [`configuration error: ${tree.error}`] : []),
    ...(tree.container?.split(' ').includes(expectedClass) ? [] : [`no ${expectedClass} container (found: ${tree.container})`]),
    ...(tree.nodes === testCase.nodes ? [] : [`${tree.nodes} nodes, expected ${testCase.nodes}`]),
    ...(tree.placed === tree.nodes ? [] : [`without a position: ${tree.nodes - tree.placed}`]),
    ...errors.slice(before),
  ];
  console.log(`${problems.length ? 'FAIL' : 'OK  '} ${testCase.project}/${testCase.view} [${mode}]: ${tree.nodes} nodes${problems.length ? `; ${problems.join('; ')}` : ''}`);
  return problems.length;
};

const runCli = promisify(execFile);

const checkRulesOnlyPlugin = async (projects) => {
  const args = ['bin/requil.mjs', 'check', join(projects, MINIMAL_PROJECT_ID), '--no-write'];
  const output = await runCli(process.execPath, args, { cwd: TOOL_ROOT }).then(
    ({ stdout }) => stdout,
    (error) => `${error.stdout ?? ''}${error.stderr ?? ''}`,
  );
  const problems = [
    ...(output.includes(`[${RULES_ONLY_FINDING}]`) ? [] : ['no finding from rules.ts']),
    ...(output.includes('plugin-not-found') ? ['plugin-not-found'] : []),
  ];
  console.log(`${problems.length ? 'FAIL' : 'OK  '} CLI check: plugin with rules.ts only${problems.length ? `; ${problems.join('; ')}` : ''}`);
  return problems.length;
};

const run = async () => {
  if (skipWithoutLocalFixtures(LOCAL_FIXTURES)) return 0;
  const server = await startViewsServer();
  const { browser } = await launchBrowser();
  try {
    const { page, errors } = await openPage(browser);
    await page.goto(`${server.url}/?project=${MINIMAL_PROJECT_ID}`);
    await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
    let failed = await checkRulesOnlyPlugin(server.projects);
    failed += await checkPluginRulesInUi(page, errors);
    for (const testCase of CASES) {
      for (const mode of MODES) failed += await checkCase(page, errors, testCase, mode);
    }
    failed += await checkShellUi(page, errors);
    await openView(page, PRODUCT_MODEL, 'compact');
    await mkdir(join(SCREENSHOTS_DIR, 'views'), { recursive: true });
    await page.screenshot({ path: SCREENSHOT });
    console.log(`screenshot: ${SCREENSHOT}`);
    await removeProjectUi(server.projects);
    const placement = await checkGraphPlacement(page, errors, server.projects);
    failed += placement.failed;
    if (LAYOUT_OUT) await writeFile(LAYOUT_OUT, `${JSON.stringify(placement.layout, null, 2)}
`, 'utf8');
    await openGraphView(page, 'fundament');
    await page.click('#bp-zoom-fit');
    await page.waitForTimeout(300);
    await page.screenshot({ path: GRAPH_SCREENSHOT });
    console.log(`screenshot: ${GRAPH_SCREENSHOT}`);
    console.log(failed ? `RESULT: ${failed} failed` : 'RESULT: OK');
    return failed ? 1 : 0;
  } finally {
    await browser.close();
    await server.close();
  }
};

run().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
