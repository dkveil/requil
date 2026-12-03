import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OPEN_TIMEOUT_MS = 30000;
const SETTLE_MS = 600;
const TEMPLATE_KEY = 'cards-endpoint';
const ENDPOINT_COUNT = 5;
const DEFAULT_CARD_WIDTH = 280;
const DRAG_DX = 120;
const DRAG_DY = 60;

const nextFrames = (page) => page.waitForFunction(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));

export const openBoard = async (page, url, project, theme) => {
  await page.goto(`${url}/?project=${project}&theme=${theme}`);
  await page.waitForFunction(() => window.blueprint?.ready === true, null, { timeout: OPEN_TIMEOUT_MS });
  await page.evaluate(() => window.blueprint.applyState({ activeView: 'board' }));
  await nextFrames(page);
  await page.waitForTimeout(SETTLE_MS);
};

const readBoard = (key) => {
  const cards = [...document.querySelectorAll('#bp-tables > [data-id]')].map((card) => ({
    id: card.getAttribute('data-id'),
    template: card.getAttribute('data-bp-card-template'),
    left: card.offsetLeft,
    top: card.offsetTop,
    width: card.offsetWidth,
    height: card.offsetHeight,
    method: card.querySelector('.bp-html-card .method')?.textContent ?? null,
    path: card.querySelector('.bp-html-card h2')?.textContent ?? null,
    rows: card.querySelectorAll('.bp-html-card li').length,
  }));
  const points = [...document.querySelectorAll('#bp-edges path')].flatMap((path) => {
    const numbers = (path.getAttribute('d') ?? '').match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return numbers.length >= 8 ? [{ x: numbers[0], y: numbers[1] }, { x: numbers[6], y: numbers[7] }] : [];
  });
  return { cards, points, styles: document.querySelectorAll(`style[data-bp-card-style="${key}"]`).length, edges: document.querySelectorAll('#bp-edges path').length };
};

const overlaps = (cards) =>
  cards.flatMap((left, index) =>
    cards.slice(index + 1).filter((right) => left.left < right.left + right.width && right.left < left.left + left.width && left.top < right.top + right.height && right.top < left.top + left.height).map((right) => `${left.id}+${right.id}`),
  );

const attachedPoints = (card, points) => points.filter((point) => (point.x === card.left || point.x === card.left + card.width) && point.y >= card.top && point.y <= card.top + card.height);

const staleGeometryPoints = (card, points) => points.filter((point) => point.x === card.left + DEFAULT_CARD_WIDTH && point.y >= card.top && point.y <= card.top + card.height);

const edgeProblems = (board, width) => {
  const endpoints = board.cards.filter((card) => card.template === TEMPLATE_KEY);
  return [
    ...(endpoints.length === ENDPOINT_COUNT ? [] : [`${endpoints.length} template cards, expected ${ENDPOINT_COUNT}`]),
    ...endpoints.filter((card) => card.width !== width).map((card) => `${card.id} is ${card.width}px wide`),
    ...endpoints.filter((card) => !card.method || !card.path?.startsWith('/') || !card.rows).map((card) => `${card.id} not rendered from the template`),
    ...endpoints.filter((card) => !attachedPoints(card, board.points).length).map((card) => `${card.id}: no edge attached to its edges`),
    ...endpoints.filter((card) => staleGeometryPoints(card, board.points).length).map((card) => `${card.id}: edge at the default width`),
    ...(board.styles === 1 ? [] : [`${board.styles} style elements for the template`]),
  ];
};

const result = (label, problems) => ({ label, ok: !problems.length, detail: problems.join('; ') });

export const themeCheck = async ({ page, errors, url, theme, screenshot }) => {
  const before = errors.length;
  await openBoard(page, url, 'demo', theme);
  const board = await page.evaluate(readBoard, TEMPLATE_KEY);
  const colors = await page.evaluate(() => {
    const method = document.querySelector('.bp-html-card .method');
    const card = method?.closest('article');
    return method && card ? { method: getComputedStyle(method).color, accent: getComputedStyle(card).getPropertyValue('--bp-accent').trim() } : null;
  });
  await page.click('#bp-zoom-fit');
  await page.waitForTimeout(300);
  if (screenshot) await page.screenshot({ path: screenshot });
  const problems = [...edgeProblems(board, 300), ...(colors?.accent ? [] : ['no --bp-accent on the card']), ...errors.slice(before)];
  return result(`demo board [${theme}]: ${board.cards.length} cards, ${board.edges} edges, endpoint cards from the template, edges attached`, problems);
};

const cardCenter = async (page, id) => {
  const box = await page.locator(`#bp-tables > [data-id="${id}"] .bp-html-card h2`).boundingBox();
  return box ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : null;
};

export const interactionChecks = async ({ page, errors, url }) => {
  const before = errors.length;
  await openBoard(page, url, 'demo', 'classic');
  const start = await page.evaluate(readBoard, TEMPLATE_KEY);
  const card = start.cards.find((candidate) => candidate.template === TEMPLATE_KEY);
  const center = card ? await cardCenter(page, card.id) : null;
  if (!card || !center) return [result('interactions: an endpoint card exists', ['missing'])];
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + DRAG_DX / 2, center.y + DRAG_DY / 2, { steps: 5 });
  await page.mouse.move(center.x + DRAG_DX, center.y + DRAG_DY, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(SETTLE_MS);
  const dragged = await page.evaluate(readBoard, TEMPLATE_KEY);
  const moved = dragged.cards.find((candidate) => candidate.id === card.id);
  const dragProblems = [
    ...(moved && moved.left !== card.left && moved.top !== card.top ? [] : [`card did not move (${JSON.stringify(moved)})`]),
    ...(moved && attachedPoints(moved, dragged.points).length ? [] : ['edges did not follow the card']),
    ...(await page.evaluate(() => !document.querySelector('#bp-details') || document.querySelector('#bp-details').hidden) ? [] : ['dragging opened the details']),
  ];
  const after = await cardCenter(page, card.id);
  if (after) await page.mouse.click(after.x, after.y);
  await page.waitForTimeout(SETTLE_MS);
  const details = await page.evaluate(() => {
    const panel = document.querySelector('#bp-details');
    return panel && !panel.hidden ? panel.textContent ?? '' : null;
  });
  const clickProblems = details != null && moved?.path && details.includes(moved.path) ? [] : [`details: ${details == null ? 'not open' : 'without the path'}`];
  await page.click('#bp-auto-layout');
  await page.waitForTimeout(SETTLE_MS);
  const arranged = await page.evaluate(readBoard, TEMPLATE_KEY);
  const arrangeProblems = [...overlaps(arranged.cards).map((pair) => `overlap ${pair}`), ...edgeProblems(arranged, 300)];
  return [
    result('drag: an HTML card moves and its edges follow', dragProblems),
    result('click: an HTML card opens the details (onCardClick: details)', clickProblems),
    result(`arrange: ${arranged.cards.length} cards, 0 overlaps, edges attached`, [...arrangeProblems, ...errors.slice(before)]),
  ];
};

export const wideCardCheck = async ({ page, errors, url, projects, screenshot }) => {
  const before = errors.length;
  const file = join(projects, 'demo', 'views', 'board.yaml');
  const original = await readFile(file, 'utf8');
  await writeFile(file, original.replace('width: 300', 'width: 460'), 'utf8');
  try {
    await page.waitForTimeout(SETTLE_MS * 2);
    await openBoard(page, url, 'demo', 'classic');
    await page.click('#bp-auto-layout');
    await page.waitForTimeout(SETTLE_MS);
    const board = await page.evaluate(readBoard, TEMPLATE_KEY);
    await page.click('#bp-zoom-fit');
    await page.waitForTimeout(300);
    if (screenshot) await page.screenshot({ path: screenshot });
    const problems = [...overlaps(board.cards).map((pair) => `overlap ${pair}`), ...edgeProblems(board, 460), ...errors.slice(before)];
    return result(`arrange with 460 px cards: ${board.cards.length} cards, 0 overlaps, edges at the real card edge`, problems);
  } finally {
    await writeFile(file, original, 'utf8');
  }
};
