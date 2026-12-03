import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from './args.mjs';
import { launchBrowser } from './browser.mjs';
import { clickDom, clickWorld } from './interact.mjs';
import { PARITY_DOCS_DIR } from './paths.mjs';
import { createReferenceSide, createToolSide } from './sides.mjs';
import { buildStates } from './states.mjs';
import { startToolServer } from './tool-server.mjs';

const ALL_ON_STATE_INDEX = 2;
const DETAILS_FEATURE = 'self-signup';
const DETAILS_GROUP = 'Rejestracja i weryfikacja biur';
const BRANCH_FOCUS = 'hub';
const SELECTED_NODE = 'bulk-summary';
const FULL_FOCUS = 'login';

const PRODUCT_PROJECT = 'product-model';
const PRODUCT_LIST_VIEW = 'katalog';
const PRODUCT_LIST_ROW = 'organizations';
const PRODUCT_CANVAS_VIEW = 'architektura';
const PALETTE_QUERY = 'org';
const EMPTY_LIST_QUERY = 'zzzz-brak-wynikow';
const OPEN_TIMEOUT_MS = 30000;
const THEME_DIRECTORIES = { minimal: 'minimal', 'minimal-dark': 'minimal-dark', 'minimal-system': 'minimal-system' };

const flows = (cardMode, focus) => ({ tab: 'flows', indexOpen: true, cardMode, focus });

const buildShots = (allOn) => [
  { name: 'model-default', saved: {}, steps: [] },
  { name: 'model-feature-details', saved: { panelOpen: true, openGroups: [DETAILS_GROUP] }, steps: [['dom', `#feature-list [data-details="${DETAILS_FEATURE}"]`]] },
  { name: 'model-all-on-arranged', saved: allOn, steps: [['dom', '#auto-layout'], ['dom', '#zoom-fit']] },
  { name: 'flows-compact-all', saved: flows('compact', ''), steps: [['dom', '#flow-index [data-mode="compact"]']] },
  { name: 'flows-compact-selected', saved: flows('compact', BRANCH_FOCUS), steps: [['dom', `#flow-index [data-focus="${BRANCH_FOCUS}"]`], ['world', `#flows-layer .node[data-node="${SELECTED_NODE}"]`]] },
  { name: 'flows-full-branch', saved: flows('full', FULL_FOCUS), steps: [['dom', `#flow-index [data-focus="${FULL_FOCUS}"]`]] },
  { name: 'migration-top', saved: { tab: 'migration' }, steps: [] },
  { name: 'migration-filter-partial', saved: { tab: 'migration' }, steps: [['dom', '#migration-layer [data-mig-filter="partial"]'], ['scroll', '#migration-layer .mig-filters']] },
];

const scrollTo = async (side, selector) => {
  const found = await side.page.evaluate((target) => {
    const element = window.__parity.q(target);
    element?.scrollIntoView({ block: 'start' });
    return !!element;
  }, selector);
  await side.settle();
  return found;
};

const STEP_ACTIONS = { dom: clickDom, world: clickWorld, scroll: scrollTo };

const shoot = async (side, shots, directory) => {
  await mkdir(directory, { recursive: true });
  const missing = [];
  for (const shot of shots) {
    await side.driver.applyState(shot.saved);
    for (const [how, selector] of shot.steps) {
      const found = await STEP_ACTIONS[how](side, selector);
      if (!found) missing.push(`${shot.name}: ${selector}`);
    }
    await side.page.screenshot({ path: join(directory, `${shot.name}.png`) });
  }
  console.log(`screenshots [${side.label}]: ${shots.length} plików w ${directory}${missing.length ? `, brakujące elementy: ${missing.join('; ')}` : ''}`);
  if (side.errors.length) console.log(`screenshots [${side.label}] błędy konsoli: ${side.errors.join(' | ')}`);
};

const openProject = async (side, projectId) => {
  await side.page.evaluate((id) => window.blueprint.openProject(id), projectId);
  await side.page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await side.settle();
};

const showView = async (side, activeView) => {
  await side.page.evaluate((view) => window.blueprint.applyState({ activeView: view }), activeView);
  await side.settle();
};

const PRODUCT_SHOTS = [
  {
    name: 'product-model-list',
    run: async (side) => {
      await showView(side, PRODUCT_LIST_VIEW);
      return clickDom(side, `.list-table tbody tr[data-id="${PRODUCT_LIST_ROW}"]`);
    },
  },
  {
    name: 'product-model-canvas',
    run: async (side) => {
      await showView(side, PRODUCT_CANVAS_VIEW);
      const arranged = await clickDom(side, '#auto-layout');
      return arranged && clickDom(side, '#zoom-fit');
    },
  },
  {
    name: 'product-model-new-project',
    run: async (side) => {
      await showView(side, PRODUCT_LIST_VIEW);
      const opened = await clickDom(side, '.project-switch');
      return opened && clickDom(side, '[data-bp-action="new-project"]');
    },
  },
  {
    name: 'product-model-palette',
    run: async (side) => {
      await showView(side, PRODUCT_LIST_VIEW);
      await side.page.keyboard.press('Control+k');
      await side.page.keyboard.type(PALETTE_QUERY);
      await side.settle();
      return !!(await side.page.$('.bp-palette'));
    },
  },
  {
    name: 'product-model-shortcuts',
    run: async (side) => {
      await side.page.locator('body').focus();
      await side.page.keyboard.press('?');
      await side.settle();
      return !!(await side.page.$('.bp-shortcuts'));
    },
  },
  {
    name: 'product-model-findings',
    run: async (side) => {
      const opened = await clickDom(side, '.project-switch');
      return opened && clickDom(side, '[data-bp-action="findings"]');
    },
  },
  {
    name: 'product-model-list-empty',
    run: async (side) => {
      await showView(side, PRODUCT_LIST_VIEW);
      await side.page.fill('.bp-list-search', EMPTY_LIST_QUERY);
      await side.settle();
      return !!(await side.page.$('.bp-list-empty .bp-list-clear'));
    },
    after: async (side) => {
      await side.page.click('.bp-list-empty .bp-list-clear');
      await side.settle();
    },
  },
];

const shootProductModel = async (side, directory) => {
  await openProject(side, PRODUCT_PROJECT);
  const missing = [];
  for (const shot of PRODUCT_SHOTS) {
    if (!(await shot.run(side))) missing.push(shot.name);
    await side.page.screenshot({ path: join(directory, `${shot.name}.png`) });
    await shot.after?.(side);
    await side.page.keyboard.press('Escape');
    await side.settle();
  }
  console.log(`screenshots [${side.label}]: ${PRODUCT_SHOTS.length} ujęć projektu ${PRODUCT_PROJECT}${missing.length ? `, nieudane: ${missing.join(', ')}` : ''}`);
};

const shootTool = async (browser, shots, toolUrl, theme) => {
  const server = toolUrl ? null : await startToolServer().catch((error) => {
    console.log(`screenshots: serwer narzędzia nie wystartował: ${error.message}`);
    return null;
  });
  const url = toolUrl ?? server?.url;
  if (!url) return;
  try {
    const directory = join(PARITY_DOCS_DIR, THEME_DIRECTORIES[theme] ?? 'tool');
    const side = await createToolSide(browser, theme ? `tool:${theme}` : 'tool', url);
    await shoot(side, shots, directory);
    await shootProductModel(side, directory);
  } catch (error) {
    console.log(`screenshots: narzędzie niedostępne (${url}): ${String(error.message).split('\n')[0]}`);
  } finally {
    await server?.close();
  }
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  const { browser } = await launchBrowser({ headed: options.headed });
  try {
    const reference = await createReferenceSide(browser, 'reference');
    const schema = await reference.driver.readSchema();
    const shots = buildShots(buildStates(schema, ALL_ON_STATE_INDEX + 1)[ALL_ON_STATE_INDEX].saved);
    if (!options.theme) await shoot(reference, shots, join(PARITY_DOCS_DIR, 'reference'));
    if (options.mode !== 'reference-only') await shootTool(browser, shots, options.toolUrl, options.theme);
  } finally {
    await browser.close();
  }
};

main().catch((error) => {
  console.error(`screenshots: ${error.message}`);
  process.exitCode = 1;
});
