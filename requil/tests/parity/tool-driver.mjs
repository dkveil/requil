import { readThemeArg } from './args.mjs';
import { waitFrames } from './interact.mjs';

export const TOOL_PREFIX = 'bp-';
export const TOOL_PROJECT_ID = 'reference-project';
const OPEN_TIMEOUT_MS = 30000;
const SETTLE_FRAMES = 2;
const DEFAULT_CARD_MODE = 'auto';
const DEFAULT_MIGRATION_FILTER = 'all';
const DEFAULT_VIEW = 'model';

export const toToolState = (saved) => ({
  switches: saved.features ?? {},
  defaultsRev: saved.defaultsRev ?? 0,
  activeView: saved.tab ?? DEFAULT_VIEW,
  panelOpen: !!saved.panelOpen,
  openGroups: saved.openGroups ?? [],
  views: {
    flows: {
      cardMode: saved.cardMode ?? DEFAULT_CARD_MODE,
      focus: saved.focus ?? '',
      showThumbs: saved.showScreens !== false,
      indexOpen: saved.indexOpen !== false,
    },
    migration: { filter: saved.migrationFilter ?? DEFAULT_MIGRATION_FILTER },
  },
  positions: saved.positions ?? {},
});

const waitForReady = (page) =>
  page.waitForFunction(() => window.blueprint?.ready === true && !!window.__parity, null, { timeout: OPEN_TIMEOUT_MS });

const ensureProject = async (page) => {
  const current = await page.evaluate(() => window.blueprint?.project?.id ?? window.blueprint?.projectId ?? null);
  if (!current || current === TOOL_PROJECT_ID) return;
  await page.evaluate((id) => window.blueprint.openProject?.(id), TOOL_PROJECT_ID);
  await waitForReady(page);
};

const toolPageUrl = (url, theme) => `${url.replace(/\/$/, '')}/?project=${TOOL_PROJECT_ID}${theme ? `&theme=${theme}` : ''}`;

export const createToolDriver = (page, { url, theme = readThemeArg(process.argv.slice(2)) }) => {
  const settle = () => waitFrames(page, SETTLE_FRAMES);
  return {
    kind: 'tool',
    prefix: TOOL_PREFIX,
    settle,
    open: async () => {
      await page.goto(toolPageUrl(url, theme));
      await waitForReady(page);
      await ensureProject(page);
    },
    applyState: async (saved) => {
      await page.evaluate((state) => window.blueprint.applyState(state), toToolState(saved));
      await settle();
    },
    readSwitches: () => page.evaluate(() => ({ ...window.blueprint.state.switches })),
  };
};
