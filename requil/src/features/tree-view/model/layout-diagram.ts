import type { TreeCompactLayout } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import { roundPath } from './round-path';
import type { VisibleEntry } from './tree-structure';

export type DiagramPosition = { x: number; y: number };

export type DiagramLayout = {
  items: VisibleEntry[];
  rowHeight: number;
  width: number;
  height: number;
  positionOf: (node: TreeNode) => DiagramPosition;
};

type DiagramLayoutParams = {
  roots: TreeNode[];
  items: VisibleEntry[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  hasThumb: (node: TreeNode) => boolean;
  layout: TreeCompactLayout;
  columnOf?: (node: TreeNode) => number;
};

type Cell = { column: number; row: number };

export const layoutDiagram = ({ roots, items, visibleChildren, hasThumb, layout, columnOf }: DiagramLayoutParams): DiagramLayout => {
  const cells = new Map<string, Cell>();
  let row = 0;
  const place = (node: TreeNode, depth: number): number => {
    const children = visibleChildren(node);
    if (!children.length) {
      cells.set(node.id, { column: columnOf ? columnOf(node) : depth, row });
      row += 1;
      return row - 1;
    }
    const rows = children.map((child) => place(child, depth + 1));
    const firstRow = rows[0] ?? row;
    cells.set(node.id, { column: columnOf ? columnOf(node) : depth, row: firstRow });
    return firstRow;
  };
  for (const root of roots) {
    place(root, 0);
    row += 1;
  }
  const rowHeight = layout.stepY + (items.some(({ node }) => hasThumb(node)) ? layout.thumbHeight + layout.thumbGap : 0);
  const positionOf = (node: TreeNode): DiagramPosition => {
    const cell = cells.get(node.id) ?? { column: 0, row: 0 };
    return { x: layout.pad + cell.column * layout.stepX, y: layout.pad + layout.headingSpace + cell.row * rowHeight };
  };
  const columns = Math.max(0, ...items.map(({ node }) => cells.get(node.id)?.column ?? 0));
  return {
    items,
    rowHeight,
    positionOf,
    width: layout.pad * 2 + columns * layout.stepX + layout.nodeWidth,
    height: layout.pad * 2 + layout.headingSpace + row * rowHeight,
  };
};

const ARROW_GAP_PX = 6;
const HEAD_BACK_PX = 7;
const HEAD_TIP_PX = 1;
const HEAD_HALF_PX = 4;
const LABEL_HEIGHT_PX = 16;
const LABEL_NUDGE_X_PX = 2;
const LABEL_TEXT_DROP_PX = 4;

export type EdgeLabelBox = { rectX: number; rectY: number; width: number; height: number; textX: number; textY: number };

export type DiagramEdgeShape = { d: string; head: string; label: EdgeLabelBox | null };

export const diagramEdgeShape = (from: DiagramPosition, to: DiagramPosition, label: string, layout: TreeCompactLayout): DiagramEdgeShape => {
  const y1 = from.y + layout.nodeHeight / 2;
  const y2 = to.y + layout.nodeHeight / 2;
  const x1 = from.x + layout.nodeWidth;
  const x2 = to.x;
  const busX = x1 + layout.bus;
  const d = roundPath([[x1, y1], [busX, y1], [busX, y2], [x2 - ARROW_GAP_PX, y2]], layout.cornerRadius);
  const head = `M${x2 - HEAD_BACK_PX},${y2 - HEAD_HALF_PX} L${x2 - HEAD_TIP_PX},${y2} L${x2 - HEAD_BACK_PX},${y2 + HEAD_HALF_PX}`;
  if (!label) return { d, head, label: null };
  const width = label.length * layout.labelCharWidth + layout.labelPadding;
  const textX = (busX + x2) / 2 + LABEL_NUDGE_X_PX;
  return {
    d,
    head,
    label: { rectX: textX - width / 2, rectY: y2 - LABEL_HEIGHT_PX / 2, width, height: LABEL_HEIGHT_PX, textX, textY: y2 + LABEL_TEXT_DROP_PX },
  };
};
