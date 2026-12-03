import type { Position } from '@core/model';
import type { AutoLayoutConfig } from '@core/views';
import { columnLefts } from './column-lefts';

export type Satellite = { id: string; anchors: string[] };

type AutoLayoutParams = {
  ids: string[];
  heights: Record<string, number>;
  widths?: Record<string, number>;
  links: [string, string][];
  satellites: Satellite[];
  config: AutoLayoutConfig;
  snap: (value: number) => number;
};

type Block = { bottom: number; width: number };

const HALF = 2;

const createTree = (treeIds: string[], links: [string, string][]) => {
  const parentsOf = (id: string) => links.filter(([, child]) => child === id).map(([parent]) => parent);
  const primaryParent = Object.fromEntries(treeIds.map((id) => [id, parentsOf(id)[0] ?? '']));
  const childrenOf = (id: string) =>
    treeIds.filter((child) => primaryParent[child] === id).sort((left, right) => parentsOf(left).length - parentsOf(right).length);
  const linked = new Set(links.flat());
  return {
    childrenOf,
    roots: treeIds.filter((id) => !primaryParent[id] && linked.has(id)),
    isolated: treeIds.filter((id) => !linked.has(id)),
  };
};

export const autoLayout = ({ ids, heights, widths = {}, links, satellites, config, snap }: AutoLayoutParams): Record<string, Position> => {
  const satelliteIds = new Set(satellites.map((satellite) => satellite.id));
  const treeIds = ids.filter((id) => !satelliteIds.has(id));
  const { childrenOf, roots, isolated } = createTree(treeIds, links);
  const heightOf = (id: string) => heights[id] ?? 0;
  const columnOf: Record<string, number> = {};
  const tops: Record<string, number> = {};
  const placeAt = (id: string, column: number, top: number) => {
    columnOf[id] = column;
    tops[id] = top;
  };

  const place = (id: string, column: number, top: number, trail: Set<string>): Block => {
    placeAt(id, column, snap(top));
    let y = snap(top);
    let width = 1;
    for (const child of childrenOf(id)) {
      if (trail.has(child)) continue;
      const block = place(child, column + 1, y, new Set([...trail, child]));
      y = block.bottom + config.gap;
      width = Math.max(width, 1 + block.width);
    }
    return { bottom: Math.max(snap(top) + heightOf(id), y - config.gap), width };
  };

  let column = 0;
  let isolatedTop = config.top;
  roots.forEach((root, index) => {
    const block = place(root, column, config.top, new Set([root]));
    if (index === 0) isolatedTop = snap(config.top + heightOf(root) + config.gap);
    column += block.width;
  });
  for (const id of isolated) {
    placeAt(id, 0, isolatedTop);
    isolatedTop = snap(isolatedTop + heightOf(id) + config.gap);
  }
  if (!roots.length) column = 1;

  const wanted = satellites
    .map(({ id, anchors }) => {
      const centers = anchors.flatMap((anchor) => {
        const top = tops[anchor];
        return top == null ? [] : [top + heightOf(anchor) / HALF];
      });
      const center = centers.length ? centers.reduce((sum, value) => sum + value, 0) / centers.length : config.top;
      return { id, top: center - heightOf(id) / HALF };
    })
    .sort((left, right) => left.top - right.top);
  let nextTop = config.top;
  for (const satellite of wanted) {
    const top = snap(Math.max(nextTop, satellite.top));
    placeAt(satellite.id, column, top);
    nextTop = top + heightOf(satellite.id) + config.gap;
  }
  const leftOf = columnLefts({ columnOf, widths, left: config.left, columnWidth: config.columnWidth, gap: config.gap });
  return Object.fromEntries(Object.entries(columnOf).map(([id, index]) => [id, { x: leftOf(index), y: tops[id] ?? config.top }]));
};
