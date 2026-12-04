import type { LayoutPositions } from './force-layout';
import type { LinkGraphNode } from './link-graph.types';

export const ZOOM_TIERS = [0.45, 0.65, 0.9, 1.25, 1.75, 2.5] as const;

export const NEVER_TIER = ZOOM_TIERS.length;

export const LABEL_FONT_PX = 11;

export const LABEL_MAX_CHARS = 34;

const CHAR_WIDTH = 0.56;
const LINE_HEIGHT = 1.3;
const LABEL_GAP_PX = 4;
const BOX_PAD_X_PX = 8;
const BOX_PAD_Y_PX = 3;

type Box = { left: number; top: number; right: number; bottom: number };

export const NO_LABELS_TIER = -1;

export const zoomTierOf = (zoom: number): number => {
  let tier = NO_LABELS_TIER;
  ZOOM_TIERS.forEach((threshold, position) => {
    if (zoom >= threshold) tier = position;
  });
  return tier;
};

export const labelText = (title: string) => (title.length > LABEL_MAX_CHARS ? `${title.slice(0, LABEL_MAX_CHARS - 1)}…` : title);

const labelBox = (node: LinkGraphNode, point: readonly [number, number], scale: number): Box => {
  const font = LABEL_FONT_PX / scale;
  const left = point[0] + node.radius + LABEL_GAP_PX / scale;
  const height = font * LINE_HEIGHT;
  const padX = BOX_PAD_X_PX / scale;
  const padY = BOX_PAD_Y_PX / scale;
  return { left: left - padX, top: point[1] - height / 2 - padY, right: left + labelText(node.title).length * font * CHAR_WIDTH + padX, bottom: point[1] + height / 2 + padY };
};

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

const createGrid = (cell: number) => {
  const cells = new Map<string, Box[]>();
  const keysOf = (box: Box) => {
    const keys: string[] = [];
    for (let x = Math.floor(box.left / cell); x <= Math.floor(box.right / cell); x += 1) {
      for (let y = Math.floor(box.top / cell); y <= Math.floor(box.bottom / cell); y += 1) keys.push(`${x}:${y}`);
    }
    return keys;
  };
  return {
    isFree: (box: Box) => keysOf(box).every((key) => !(cells.get(key) ?? []).some((other) => overlaps(box, other))),
    add: (box: Box) =>
      keysOf(box).forEach((key) => {
        const list = cells.get(key);
        if (list) list.push(box);
        else cells.set(key, [box]);
      }),
  };
};

export const labelTiers = (nodes: LinkGraphNode[], positions: LayoutPositions): Uint8Array => {
  const tiers = new Uint8Array(nodes.length).fill(NEVER_TIER);
  const order = nodes.map((_, position) => position).sort((a, b) => (nodes[b]?.degree ?? 0) - (nodes[a]?.degree ?? 0) || a - b);
  ZOOM_TIERS.forEach((scale, tier) => {
    const grid = createGrid((LABEL_FONT_PX * LINE_HEIGHT * 4) / scale);
    const placed = order.filter((position) => (tiers[position] ?? NEVER_TIER) < tier);
    const rest = order.filter((position) => (tiers[position] ?? NEVER_TIER) >= tier);
    for (const position of [...placed, ...rest]) {
      const node = nodes[position];
      const point = node ? positions[node.address] : null;
      if (!node || !point) continue;
      const box = labelBox(node, point, scale);
      const isPlaced = (tiers[position] ?? NEVER_TIER) < tier;
      if (!isPlaced && !grid.isFree(box)) continue;
      grid.add(box);
      if (!isPlaced) tiers[position] = tier;
    }
  });
  return tiers;
};
