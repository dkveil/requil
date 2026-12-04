import type { TreeFullLayout } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import { roundPath } from './round-path';

export type CardPosition = { left: number; top: number };

export type FullEdge = {
  fromId: string;
  toId: string;
  isCrossing: boolean;
  isToRef: boolean;
  color: string;
  d: string;
  head: string;
  label: { x: number; y: number; text: string } | null;
};

export type FullTreeLayout = {
  signature: string;
  positions: Map<string, CardPosition>;
  headings: Map<string, number>;
  width: number;
  height: number;
  edges: FullEdge[];
};

export type FullLayoutParams = {
  roots: TreeNode[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  heightOf: (node: TreeNode) => number;
  isRef: (node: TreeNode) => boolean;
  groupIdOf: (node: TreeNode) => string;
  colorOf: (node: TreeNode) => string;
  edgeLabelOf: (node: TreeNode) => string;
  layout: TreeFullLayout;
};

const ARROW_GAP_PX = 5;
const HEAD_BACK_PX = 6;
const HEAD_HALF_PX = 4;

const fullEdge = (params: FullLayoutParams, node: TreeNode, child: TreeNode, from: [number, number], to: [number, number]): FullEdge => {
  const { layout } = params;
  const [fromX, fromY] = from;
  const [toX, toY] = to;
  const isToRef = params.isRef(child);
  const isCrossing = !isToRef && params.groupIdOf(child) !== params.groupIdOf(node);
  const label = params.edgeLabelOf(child);
  return {
    fromId: node.id,
    toId: child.id,
    isCrossing,
    isToRef,
    color: isCrossing ? params.colorOf(child) : '',
    d: roundPath([[fromX, fromY], [fromX + layout.bus, fromY], [fromX + layout.bus, toY], [toX - ARROW_GAP_PX, toY]], layout.cornerRadius),
    head: `M${toX - HEAD_BACK_PX},${toY - HEAD_HALF_PX} L${toX},${toY} L${toX - HEAD_BACK_PX},${toY + HEAD_HALF_PX}`,
    label: label ? { x: toX - layout.labelOffsetX, y: toY - layout.labelOffsetY, text: label } : null,
  };
};

type SignatureParts = Omit<FullTreeLayout, 'signature'>;

const signatureOf = ({ positions, headings, ...rest }: SignatureParts) =>
  JSON.stringify({ positions: [...positions], headings: [...headings], ...rest });

export const layoutFull = (params: FullLayoutParams): FullTreeLayout => {
  const { layout } = params;
  const step = layout.cardWidth + layout.gapX;
  const positions = new Map<string, CardPosition>();
  const headings = new Map<string, number>();
  const edges: FullEdge[] = [];
  let width = 0;
  const place = (node: TreeNode, depth: number, top: number): number => {
    positions.set(node.id, { left: depth * step, top });
    width = Math.max(width, depth * step + layout.cardWidth);
    let y = top;
    for (const child of params.visibleChildren(node)) {
      const childTop = y;
      y = place(child, depth + 1, y) + layout.gapY;
      const from: [number, number] = [depth * step + layout.cardWidth, top + layout.anchorY];
      const to: [number, number] = [(depth + 1) * step, childTop + layout.anchorY];
      edges.push(fullEdge(params, node, child, from, to));
    }
    return Math.max(top + params.heightOf(node), y - layout.gapY);
  };
  let top = 0;
  for (const root of params.roots) {
    headings.set(root.id, top);
    top = place(root, 0, top + layout.headingHeight) + layout.rootGap;
  }
  const parts: SignatureParts = { positions, headings, width, height: top - layout.rootGap, edges };
  return { signature: signatureOf(parts), ...parts };
};
