import { computeForceLayout, createForceLayout, type LayoutPositions } from '@features/links-view/model/force-layout';
import { createRandom } from '@features/links-view/model/seeded-random';

type Check = { label: string; ok: boolean; detail?: string };

const LARGE_NODES = 1500;
const LARGE_EDGES = 4000;
const TIME_BUDGET_MS = 4000;
const STABLE_MEAN_SHIFT = 12;

const check = (label: string, ok: boolean, detail = ''): Check => ({ label, ok, detail });

const generatedGraph = (nodeCount: number, edgeCount: number, seed: number) => {
  const random = createRandom(seed);
  const ids = Array.from({ length: nodeCount }, (_, index) => `item/n${index}`);
  const links: Array<[number, number]> = [];
  const seen = new Set<string>();
  for (let index = 1; index < nodeCount && links.length < edgeCount; index += 1) {
    const parent = Math.floor(random() * index);
    links.push([index, parent]);
    seen.add(`${index}:${parent}`);
  }
  while (links.length < edgeCount) {
    const source = Math.floor(random() * nodeCount);
    const target = Math.floor(Math.pow(random(), 2) * nodeCount);
    const key = `${source}:${target}`;
    if (source === target || seen.has(key)) continue;
    seen.add(key);
    links.push([source, target]);
  }
  return { ids, links };
};

const allFinite = (positions: LayoutPositions) => Object.values(positions).every(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

const meanShift = (before: LayoutPositions, after: LayoutPositions) => {
  const ids = Object.keys(before);
  const total = ids.reduce((sum, id) => {
    const [x0, y0] = before[id] ?? [0, 0];
    const [x1, y1] = after[id] ?? [0, 0];
    return sum + Math.hypot(x1 - x0, y1 - y0);
  }, 0);
  return total / Math.max(1, ids.length);
};

const spread = (positions: LayoutPositions) => {
  const xs = Object.values(positions).map(([x]) => x);
  return Math.max(...xs) - Math.min(...xs);
};

export const main = async (): Promise<Check[]> => {
  const small = generatedGraph(60, 90, 7);
  const first = computeForceLayout({ ...small, seed: 'small' });
  const second = computeForceLayout({ ...small, seed: 'small' });
  const deterministic = JSON.stringify(first) === JSON.stringify(second);

  const grown = { ids: [...small.ids, 'item/added'], links: [...small.links, [small.ids.length, 3] as [number, number]] };
  const regrown = computeForceLayout({ ...grown, seed: 'small', previous: first });
  const shift = meanShift(first, Object.fromEntries(small.ids.map((id) => [id, regrown[id] ?? [0, 0]])));
  const [ax, ay] = regrown['item/added'] ?? [Infinity, Infinity];
  const [nx, ny] = regrown['item/n3'] ?? [0, 0];
  const addedNear = Math.hypot(ax - nx, ay - ny) < 160;

  const pinnedId = 'item/n5';
  const pinned = computeForceLayout({ ...small, seed: 'small', previous: first, pinned: { [pinnedId]: [500, 500] } });
  const pinHolds = pinned[pinnedId]?.[0] === 500 && pinned[pinnedId]?.[1] === 500;

  const large = generatedGraph(LARGE_NODES, LARGE_EDGES, 11);
  const started = performance.now();
  const layout = createForceLayout({ ...large, seed: 'large' });
  let slices = 0;
  while (!layout.tick(8)) slices += 1;
  const elapsed = performance.now() - started;
  const positions = layout.positions();
  console.log(`layout: ${LARGE_NODES} nodes, ${LARGE_EDGES} edges in ${Math.round(elapsed)} ms (${slices + 1} slices), spread ${Math.round(spread(positions))}`);

  return [
    check('layout: the same graph and seed give the same positions', deterministic),
    check('layout: adding a node moves the others little and places it near its neighbour', shift < STABLE_MEAN_SHIFT && addedNear, `mean shift ${shift.toFixed(2)}, near ${addedNear}`),
    check('layout: a pinned node keeps its position', pinHolds, JSON.stringify(pinned[pinnedId])),
    check('layout: every position is a finite number', allFinite(first) && allFinite(regrown) && allFinite(positions)),
    check(`layout: ${LARGE_NODES} nodes and ${LARGE_EDGES} edges within ${TIME_BUDGET_MS} ms`, elapsed < TIME_BUDGET_MS && Object.keys(positions).length === LARGE_NODES, `${Math.round(elapsed)} ms`),
  ];
};
