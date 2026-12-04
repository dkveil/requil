import type { TreeFullLayout } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import type { JoinedLink } from './joined-links';
import { layoutFullLinks, type CardBox } from './layout-full-links';
import { roundPath } from './round-path';
import type { LinkShape } from './route-links';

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
  links: LinkShape[];
};

export type FullLayoutParams = {
  roots: TreeNode[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  heightOf: (node: TreeNode) => number;
  isRef: (node: TreeNode) => boolean;
  groupIdOf: (node: TreeNode) => string;
  colorOf: (node: TreeNode) => string;
  edgeLabelOf: (node: TreeNode) => string;
  headingOf: (node: TreeNode) => string;
  layout: TreeFullLayout;
  columnOf?: (node: TreeNode) => number;
  links?: JoinedLink[];
};

const ARROW_GAP_PX = 5;
const HEAD_BACK_PX = 6;
const HEAD_HALF_PX = 4;
const NO_LINKS: JoinedLink[] = [];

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

const signatureOf = ({ positions, headings, links, ...rest }: SignatureParts) =>
  JSON.stringify({ positions: [...positions], headings: [...headings], links: links.map((shape) => [shape.link.via.id, shape.d]), ...rest });

export const layoutFull = (params: FullLayoutParams): FullTreeLayout => {
  const { layout } = params;
  const step = layout.cardWidth + layout.gapX;
  const cards = new Map<string, CardBox>();
  const headings = new Map<string, number>();
  const edges: FullEdge[] = [];
  const leftOf = (node: TreeNode, depth: number) => (params.columnOf ? params.columnOf(node) : depth) * step;
  let width = 0;
  const place = (node: TreeNode, depth: number, top: number): number => {
    const left = leftOf(node, depth);
    const height = params.heightOf(node);
    cards.set(node.id, { left, top, height });
    width = Math.max(width, left + layout.cardWidth);
    let y = top;
    for (const child of params.visibleChildren(node)) {
      const childTop = y;
      y = place(child, depth + 1, y) + layout.gapY;
      const from: [number, number] = [left + layout.cardWidth, top + layout.anchorY];
      const to: [number, number] = [leftOf(child, depth + 1), childTop + layout.anchorY];
      edges.push(fullEdge(params, node, child, from, to));
    }
    return Math.max(top + height, y - layout.gapY);
  };
  let top = 0;
  for (const root of params.roots) {
    headings.set(root.id, top);
    top = place(root, 0, top + layout.headingHeight) + layout.rootGap;
  }
  const links = layoutFullLinks({
    links: params.links ?? NO_LINKS,
    cards,
    headings: params.roots.map((root) => ({ left: 0, top: headings.get(root.id) ?? 0, text: params.headingOf(root) })),
    labelOf: params.edgeLabelOf,
    constants: layout,
  });
  const positions = new Map([...cards].map(([id, card]) => [id, { left: card.left, top: card.top }]));
  const parts: SignatureParts = { positions, headings, width, height: top - layout.rootGap, edges, links };
  return { signature: signatureOf(parts), ...parts };
};
