type Cell = {
  x0: number;
  y0: number;
  size: number;
  mass: number;
  cx: number;
  cy: number;
  body: number;
  children: Array<Cell | null> | null;
};

export type Bodies = { x: Float64Array; y: Float64Array; vx: Float64Array; vy: Float64Array; count: number };

const THETA_SQUARED = 0.81;
const MIN_DISTANCE_SQUARED = 1;
const MAX_DEPTH = 32;
const QUADRANTS = 4;

const createCell = (x0: number, y0: number, size: number): Cell => ({ x0, y0, size, mass: 0, cx: 0, cy: 0, body: -1, children: null });

const quadrantOf = (cell: Cell, x: number, y: number) => {
  const half = cell.size / 2;
  return (x >= cell.x0 + half ? 1 : 0) + (y >= cell.y0 + half ? 2 : 0);
};

const childOf = (cell: Cell, quadrant: number): Cell => {
  const children = cell.children ?? (cell.children = new Array<Cell | null>(QUADRANTS).fill(null));
  const existing = children[quadrant];
  if (existing) return existing;
  const half = cell.size / 2;
  const child = createCell(cell.x0 + (quadrant & 1 ? half : 0), cell.y0 + (quadrant & 2 ? half : 0), half);
  children[quadrant] = child;
  return child;
};

const insert = (cell: Cell, bodies: Bodies, body: number, depth: number) => {
  const x = bodies.x[body] ?? 0;
  const y = bodies.y[body] ?? 0;
  cell.cx = (cell.cx * cell.mass + x) / (cell.mass + 1);
  cell.cy = (cell.cy * cell.mass + y) / (cell.mass + 1);
  cell.mass += 1;
  if (cell.mass === 1) {
    cell.body = body;
    return;
  }
  if (depth >= MAX_DEPTH) return;
  if (cell.body >= 0) {
    const previous = cell.body;
    cell.body = -1;
    insert(childOf(cell, quadrantOf(cell, bodies.x[previous] ?? 0, bodies.y[previous] ?? 0)), bodies, previous, depth + 1);
  }
  insert(childOf(cell, quadrantOf(cell, x, y)), bodies, body, depth + 1);
};

const buildTree = (bodies: Bodies): Cell => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < bodies.count; index += 1) {
    const x = bodies.x[index] ?? 0;
    const y = bodies.y[index] ?? 0;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const size = Math.max(maxX - minX, maxY - minY, 1) * 1.0001;
  const root = createCell(minX, minY, size);
  for (let index = 0; index < bodies.count; index += 1) insert(root, bodies, index, 0);
  return root;
};

const applyCell = (cell: Cell, bodies: Bodies, body: number, strength: number) => {
  if (!cell.mass || cell.body === body) return;
  const x = bodies.x[body] ?? 0;
  const y = bodies.y[body] ?? 0;
  const dx = cell.cx - x;
  const dy = cell.cy - y;
  const distanceSquared = Math.max(dx * dx + dy * dy, MIN_DISTANCE_SQUARED);
  const isLeaf = !cell.children;
  if (isLeaf || (cell.size * cell.size) / distanceSquared < THETA_SQUARED) {
    const weight = (strength * cell.mass) / distanceSquared;
    bodies.vx[body] = (bodies.vx[body] ?? 0) + dx * weight;
    bodies.vy[body] = (bodies.vy[body] ?? 0) + dy * weight;
    return;
  }
  for (const child of cell.children ?? []) if (child) applyCell(child, bodies, body, strength);
};

export const applyRepulsion = (bodies: Bodies, strength: number) => {
  const root = buildTree(bodies);
  for (let body = 0; body < bodies.count; body += 1) applyCell(root, bodies, body, strength);
};
