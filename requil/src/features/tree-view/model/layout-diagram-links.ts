import type { TreeCompactLayout } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import type { JoinedLink } from './joined-links';
import type { DiagramLayout } from './layout-diagram';
import { laneOfTargets, routeLink, type Box, type LinkGeometry, type LinkShape } from './route-links';

type CompactLinksParams = {
  layout: DiagramLayout;
  links: JoinedLink[];
  roots: TreeNode[];
  hasThumb: (node: TreeNode) => boolean;
  chipNames: (node: TreeNode) => string[];
  headingOf: (node: TreeNode) => string;
  labelOf: (node: TreeNode) => string;
  constants: TreeCompactLayout;
};

const CHIPS_WIDTH_PX = 190;
const CHIP_ROW_PX = 16;
const CHIP_ROW_GAP_PX = 3;
const CHIP_CHAR_PX = 5.6;
const CHIP_PADDING_PX = 15;
const HEADING_CHAR_PX = 9;
const HEADING_HEIGHT_PX = 18;
const LANE_OUT_PX = 8;
const LANE_IN_PX = 10;
const LANE_STEP_PX = 4;
const CHANNEL_PX = 14;
const MARGIN_PX = 9;
const ENTRY_DROP_PX = 14;

const chipRows = (names: string[]) => {
  let rows = 1;
  let used = 0;
  for (const name of names) {
    const width = name.length * CHIP_CHAR_PX + CHIP_PADDING_PX;
    if (used && used + width > CHIPS_WIDTH_PX) {
      rows += 1;
      used = 0;
    }
    used += width;
  }
  return rows;
};

const nodeObstacles = (params: CompactLinksParams, node: TreeNode): Box[] => {
  const { layout, constants } = params;
  const { x, y } = layout.positionOf(node);
  const boxes: Box[] = [{ left: x, top: y, right: x + constants.nodeWidth, bottom: y + constants.nodeHeight }];
  const thumb = params.hasThumb(node);
  if (thumb) {
    const top = y + constants.nodeHeight + constants.attachGap;
    boxes.push({ left: x, top, right: x + constants.nodeWidth, bottom: top + constants.thumbHeight });
  }
  const names = params.chipNames(node);
  if (names.length) {
    const top = y + constants.nodeHeight + (thumb ? constants.thumbHeight + constants.thumbGap : constants.attachGap);
    const rows = chipRows(names);
    boxes.push({ left: x, top, right: x + CHIPS_WIDTH_PX, bottom: top + rows * CHIP_ROW_PX + (rows - 1) * CHIP_ROW_GAP_PX });
  }
  return boxes;
};

const headingObstacle = (params: CompactLinksParams, root: TreeNode): Box => {
  const { x, y } = params.layout.positionOf(root);
  const top = y - params.constants.headingLift;
  return { left: x, top, right: x + params.headingOf(root).length * HEADING_CHAR_PX, bottom: top + HEADING_HEIGHT_PX };
};

export const layoutCompactLinks = (params: CompactLinksParams): LinkShape[] => {
  const { layout, links, constants } = params;
  if (!links.length) return [];
  const obstacles = [...layout.items.flatMap(({ node }) => nodeObstacles(params, node)), ...params.roots.map((root) => headingObstacle(params, root))];
  const geometry: LinkGeometry = {
    laneOut: CHIPS_WIDTH_PX - constants.nodeWidth + LANE_OUT_PX,
    laneIn: LANE_IN_PX,
    laneStep: LANE_STEP_PX,
    channel: CHANNEL_PX,
    margin: MARGIN_PX,
    radius: constants.cornerRadius,
    charWidth: constants.labelCharWidth,
    labelPadding: constants.labelPadding,
  };
  const laneOf = laneOfTargets(links);
  return links.map((link) => {
    const from = layout.positionOf(link.from);
    const to = layout.positionOf(link.to);
    return routeLink({
      link,
      label: params.labelOf(link.via),
      source: { exitX: from.x + constants.nodeWidth, exitY: from.y + constants.nodeHeight / 2 },
      target: { box: { left: to.x, top: to.y, right: to.x + constants.nodeWidth, bottom: to.y + constants.nodeHeight }, entryY: to.y + ENTRY_DROP_PX },
      lane: laneOf(link),
      obstacles,
      geometry,
    });
  });
};
