import { applyRepulsion, type Bodies } from './repulsion';
import { createRandom, hashText } from './seeded-random';

export type LayoutPoint = readonly [number, number];

export type LayoutPositions = Record<string, LayoutPoint>;

export type ForceLayoutInput = {
  ids: readonly string[];
  links: ReadonlyArray<readonly [number, number]>;
  seed?: string;
  previous?: LayoutPositions;
  pinned?: LayoutPositions;
};

export type ForceLayout = {
  tick: (count: number) => boolean;
  isDone: () => boolean;
  positions: () => LayoutPositions;
  progress: () => number;
};

const LINK_DISTANCE = 46;
const SMALL_GRAPH_EXTRA_DISTANCE = 34;
const SMALL_GRAPH_NODES = 200;
const CHARGE_STRENGTH = -150;
const GRAVITY_STRENGTH = 0.035;
const VELOCITY_KEEP = 0.6;
const ALPHA_MIN = 0.001;
const ALPHA_DECAY = 1 - Math.pow(ALPHA_MIN, 1 / 300);
const FULL_ALPHA = 1;
const SETTLE_ALPHA = 0.08;
const INITIAL_RADIUS = 14;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const NEIGHBOUR_JITTER = 18;
const POSITION_PRECISION = 10;

const roundPosition = (value: number) => Math.round(value * POSITION_PRECISION) / POSITION_PRECISION;

const spiralPoint = (index: number): LayoutPoint => {
  const radius = INITIAL_RADIUS * Math.sqrt(0.5 + index);
  const angle = index * GOLDEN_ANGLE;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
};

const neighboursOf = (count: number, links: ForceLayoutInput['links']) => {
  const neighbours: number[][] = Array.from({ length: count }, () => []);
  for (const [source, target] of links) {
    neighbours[source]?.push(target);
    neighbours[target]?.push(source);
  }
  return neighbours;
};

const placeNew = (bodies: Bodies, known: Uint8Array, neighbours: number[][], random: () => number) => {
  let spiral = 0;
  const pending: number[] = [];
  for (let index = 0; index < bodies.count; index += 1) if (!known[index]) pending.push(index);
  let progressed = true;
  while (pending.length && progressed) {
    progressed = false;
    for (let position = pending.length - 1; position >= 0; position -= 1) {
      const index = pending[position] ?? 0;
      const placed = (neighbours[index] ?? []).filter((other) => known[other]);
      if (!placed.length) continue;
      const x = placed.reduce((sum, other) => sum + (bodies.x[other] ?? 0), 0) / placed.length;
      const y = placed.reduce((sum, other) => sum + (bodies.y[other] ?? 0), 0) / placed.length;
      bodies.x[index] = x + (random() - 0.5) * NEIGHBOUR_JITTER;
      bodies.y[index] = y + (random() - 0.5) * NEIGHBOUR_JITTER;
      known[index] = 1;
      pending.splice(position, 1);
      progressed = true;
    }
  }
  const hasKnown = known.some(Boolean);
  for (const index of pending) {
    const [x, y] = spiralPoint(hasKnown ? bodies.count + spiral : index);
    spiral += 1;
    bodies.x[index] = x + (random() - 0.5);
    bodies.y[index] = y + (random() - 0.5);
  }
};

const createBodies = (input: ForceLayoutInput, random: () => number) => {
  const count = input.ids.length;
  const bodies: Bodies = { x: new Float64Array(count), y: new Float64Array(count), vx: new Float64Array(count), vy: new Float64Array(count), count };
  const known = new Uint8Array(count);
  const fixed = new Uint8Array(count);
  input.ids.forEach((id, index) => {
    const pinned = input.pinned?.[id];
    const point = pinned ?? input.previous?.[id];
    if (pinned) fixed[index] = 1;
    if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return;
    bodies.x[index] = point[0];
    bodies.y[index] = point[1];
    known[index] = 1;
  });
  const knownCount = known.reduce((sum, value) => sum + value, 0);
  placeNew(bodies, known, neighboursOf(count, input.links), random);
  return { bodies, fixed, knownCount };
};

const linkCounts = (count: number, links: ForceLayoutInput['links']) => {
  const counts = new Float64Array(count);
  for (const [source, target] of links) {
    counts[source] = (counts[source] ?? 0) + 1;
    counts[target] = (counts[target] ?? 0) + 1;
  }
  return counts;
};

const linkDistanceOf = (count: number) => LINK_DISTANCE + SMALL_GRAPH_EXTRA_DISTANCE * Math.max(0, 1 - count / SMALL_GRAPH_NODES);

const applyLinks = (bodies: Bodies, links: ForceLayoutInput['links'], counts: Float64Array, alpha: number) => {
  const distance = linkDistanceOf(bodies.count);
  for (const [source, target] of links) {
    const sourceCount = counts[source] ?? 1;
    const targetCount = counts[target] ?? 1;
    const dx = (bodies.x[target] ?? 0) + (bodies.vx[target] ?? 0) - (bodies.x[source] ?? 0) - (bodies.vx[source] ?? 0) || 1e-6;
    const dy = (bodies.y[target] ?? 0) + (bodies.vy[target] ?? 0) - (bodies.y[source] ?? 0) - (bodies.vy[source] ?? 0) || 1e-6;
    const length = Math.sqrt(dx * dx + dy * dy);
    const pull = ((length - distance) / length) * alpha * (1 / Math.min(sourceCount, targetCount));
    const bias = sourceCount / (sourceCount + targetCount);
    bodies.vx[target] = (bodies.vx[target] ?? 0) - dx * pull * bias;
    bodies.vy[target] = (bodies.vy[target] ?? 0) - dy * pull * bias;
    bodies.vx[source] = (bodies.vx[source] ?? 0) + dx * pull * (1 - bias);
    bodies.vy[source] = (bodies.vy[source] ?? 0) + dy * pull * (1 - bias);
  }
};

const integrate = (bodies: Bodies, fixed: Uint8Array, alpha: number) => {
  for (let index = 0; index < bodies.count; index += 1) {
    if (fixed[index]) {
      bodies.vx[index] = 0;
      bodies.vy[index] = 0;
      continue;
    }
    const x = bodies.x[index] ?? 0;
    const y = bodies.y[index] ?? 0;
    const vx = ((bodies.vx[index] ?? 0) - x * GRAVITY_STRENGTH * alpha) * VELOCITY_KEEP;
    const vy = ((bodies.vy[index] ?? 0) - y * GRAVITY_STRENGTH * alpha) * VELOCITY_KEEP;
    bodies.vx[index] = vx;
    bodies.vy[index] = vy;
    bodies.x[index] = x + vx;
    bodies.y[index] = y + vy;
  }
};

export const createForceLayout = (input: ForceLayoutInput): ForceLayout => {
  const random = createRandom(hashText(input.seed ?? input.ids.join('\n')));
  const { bodies, fixed, knownCount } = createBodies(input, random);
  const counts = linkCounts(bodies.count, input.links);
  const startAlpha = knownCount && knownCount >= bodies.count / 2 ? SETTLE_ALPHA : FULL_ALPHA;
  const totalTicks = Math.max(1, Math.ceil(Math.log(ALPHA_MIN / startAlpha) / Math.log(1 - ALPHA_DECAY)));
  let alpha = startAlpha;
  let ticks = 0;

  const isDone = () => ticks >= totalTicks || bodies.count === 0;

  const tick = (count: number) => {
    for (let step = 0; step < count && !isDone(); step += 1) {
      alpha += (0 - alpha) * ALPHA_DECAY;
      applyLinks(bodies, input.links, counts, alpha);
      applyRepulsion(bodies, CHARGE_STRENGTH * alpha);
      integrate(bodies, fixed, alpha);
      ticks += 1;
    }
    return isDone();
  };

  const positions = (): LayoutPositions => {
    const result: Record<string, LayoutPoint> = {};
    input.ids.forEach((id, index) => {
      result[id] = [roundPosition(bodies.x[index] ?? 0), roundPosition(bodies.y[index] ?? 0)];
    });
    return result;
  };

  return { tick, isDone, positions, progress: () => Math.min(1, ticks / totalTicks) };
};

export const computeForceLayout = (input: ForceLayoutInput): LayoutPositions => {
  const layout = createForceLayout(input);
  layout.tick(Number.POSITIVE_INFINITY);
  return layout.positions();
};
