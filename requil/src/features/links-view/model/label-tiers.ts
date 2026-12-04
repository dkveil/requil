import type { LayoutPositions } from './force-layout';
import { createGrid, type Box } from './label-grid';
import type { LinkGraphNode } from './link-graph.types';

export const ZOOM_TIERS = [0.45, 0.65, 0.9, 1.25, 1.75, 2.5] as const;

export const NEVER_TIER = ZOOM_TIERS.length;

export const LABEL_FONT_PX = 11;

export const LABEL_MAX_CHARS = 34;

const LABEL_CHAR_WIDTH = 0.56;

export const LABEL_LINE_HEIGHT = 1.3;

const LABEL_GAP_PX = 4;
const BOX_PAD_X_PX = 8;
const BOX_PAD_Y_PX = 3;

export const NO_LABELS_TIER = -1;

const NO_LABELS_SCALE = 0.3;

export const tierScale = (tier: number): number => ZOOM_TIERS[tier] ?? NO_LABELS_SCALE;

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
  const height = font * LABEL_LINE_HEIGHT;
  const padX = BOX_PAD_X_PX / scale;
  const padY = BOX_PAD_Y_PX / scale;
  return { left: left - padX, top: point[1] - height / 2 - padY, right: left + labelText(node.title).length * font * LABEL_CHAR_WIDTH + padX, bottom: point[1] + height / 2 + padY };
};

export const labelTiers = (nodes: LinkGraphNode[], positions: LayoutPositions): Uint8Array => {
  const tiers = new Uint8Array(nodes.length).fill(NEVER_TIER);
  const order = nodes.map((_, position) => position).sort((a, b) => (nodes[b]?.degree ?? 0) - (nodes[a]?.degree ?? 0) || a - b);
  ZOOM_TIERS.forEach((scale, tier) => {
    const grid = createGrid((LABEL_FONT_PX * LABEL_LINE_HEIGHT * 4) / scale);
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
