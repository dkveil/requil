import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';

const OPEN_TIMEOUT_MS = 30000;
const SAVE_WAIT_MS = 600;

export const PLACEMENT_PROJECT = 'product-model';
export const PLACEMENT_VIEWS = ['architektura', 'fundament', 'schemat-bazy'];

const readCards = () =>
  [...document.querySelectorAll('#bp-tables > [data-id]')].map((card) => ({
    id: card.getAttribute('data-id'),
    left: card.offsetLeft,
    top: card.offsetTop,
    right: card.offsetLeft + card.offsetWidth,
    bottom: card.offsetTop + card.offsetHeight,
  }));

const overlapPairs = (cards) =>
  cards.flatMap((left, index) =>
    cards
      .slice(index + 1)
      .filter((right) => left.left < right.right && right.left < left.right && left.top < right.bottom && right.top < left.bottom)
      .map((right) => `${left.id}+${right.id}`),
  );

const nextFrames = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

export const removeProjectUi = (projectsDir) => rm(join(projectsDir, PLACEMENT_PROJECT, 'ui'), { recursive: true, force: true });

export const openGraphView = async (page, view) => {
  await page.click(`#bp-tabs [data-tab="${view}"]`);
  await nextFrames(page);
  await page.waitForTimeout(SAVE_WAIT_MS);
};

const readSavedLayout = async (projectsDir) => {
  const file = join(projectsDir, PLACEMENT_PROJECT, 'ui', 'layout.json');
  return existsSync(file) ? JSON.parse(await readFile(file, 'utf8')) : {};
};

const openPlacementProject = async (page) => {
  await page.evaluate((id) => window.blueprint.openProject(id), PLACEMENT_PROJECT);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
};

const cardKey = (card) => `${card.id}@${card.left},${card.top}`;

export const checkGraphPlacement = async (page, errors, projectsDir) => {
  await openPlacementProject(page);
  let failed = 0;
  const firstPass = {};
  const layout = {};
  for (const view of PLACEMENT_VIEWS) {
    const before = errors.length;
    await openGraphView(page, view);
    const cards = await page.evaluate(readCards);
    firstPass[view] = cards.map(cardKey).sort().join('|');
    layout[view] = { positions: Object.fromEntries(cards.map((card) => [card.id, { x: card.left, y: card.top }])) };
    const pairs = overlapPairs(cards);
    const problems = [...(cards.length ? [] : ['brak kart']), ...(pairs.length ? [`nakładania ${pairs.length}: ${pairs.slice(0, 4).join(', ')}`] : []), ...errors.slice(before)];
    console.log(`${problems.length ? 'BŁĄD' : 'OK  '} ${PLACEMENT_PROJECT}/${view} ${cards.length} kart, nakładania: ${pairs.length}${problems.length ? `; ${problems.join('; ')}` : ''}`);
    failed += problems.length ? 1 : 0;
  }
  await openPlacementProject(page);
  const moved = [];
  for (const view of PLACEMENT_VIEWS) {
    await openGraphView(page, view);
    const cards = await page.evaluate(readCards);
    if (cards.map(cardKey).sort().join('|') !== firstPass[view]) moved.push(view);
  }
  const saved = await readSavedLayout(projectsDir);
  console.log(`${moved.length ? 'BŁĄD' : 'OK  '} układ zapisany w ui/layout.json i taki sam po ponownym wczytaniu (${Object.keys(saved).length} plansz w pliku)${moved.length ? `; zmienione: ${moved.join(', ')}` : ''}`);
  return { failed: failed + (moved.length ? 1 : 0), layout };
};
