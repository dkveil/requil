import type { LayoutPositions } from './force-layout';
import { labelText, LABEL_FONT_PX } from './label-tiers';
import type { LinkGraph } from './link-graph.types';

const FRAME_WIDTH_PX = 672;
const FRAME_HEIGHT_PX = 280;
const PADDING = 24;
const CHAR_WIDTH = 0.56;
const MAX_SCALE = 1.8;

export const sceneBox = (graph: LinkGraph, positions: LayoutPositions) => {
  let left = 0;
  let top = 0;
  let right = 0;
  let bottom = 0;
  for (const node of graph.nodes) {
    const point = positions[node.address];
    if (!point) continue;
    left = Math.min(left, point[0] - node.radius);
    top = Math.min(top, point[1] - node.radius);
    right = Math.max(right, point[0] + node.radius + labelText(node.title).length * LABEL_FONT_PX * CHAR_WIDTH);
    bottom = Math.max(bottom, point[1] + node.radius);
  }
  const width = right - left + PADDING * 2;
  const height = bottom - top + PADDING * 2;
  const scale = Math.min(MAX_SCALE, FRAME_WIDTH_PX / width, FRAME_HEIGHT_PX / height);
  const fullWidth = FRAME_WIDTH_PX / scale;
  const fullHeight = FRAME_HEIGHT_PX / scale;
  const x = (left + right) / 2 - fullWidth / 2;
  const y = (top + bottom) / 2 - fullHeight / 2;
  return { viewBox: `${Math.round(x)} ${Math.round(y)} ${Math.round(fullWidth)} ${Math.round(fullHeight)}`, font: Math.round((LABEL_FONT_PX / scale) * 10) / 10 };
};
