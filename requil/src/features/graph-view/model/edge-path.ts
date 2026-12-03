import type { CardGeometry, EdgeGeometry } from '@core/views';

type Box = { left: number; top: number; width: number };

type EdgePathParams = {
  source: Box;
  target: Box;
  fromY: number;
  card: CardGeometry;
  edge: EdgeGeometry;
};

export const edgePath = ({ source, target, fromY, card, edge }: EdgePathParams) => {
  const toY = target.top + card.anchorY;
  const isSameColumn = target.left >= source.left ? target.left - source.left < source.width : source.left - target.left < target.width;
  const isLeftwards = !isSameColumn && target.left < source.left;
  const fromX = isLeftwards ? source.left : source.left + source.width;
  const toX = isLeftwards || isSameColumn ? target.left + target.width : target.left;
  const bend = isSameColumn ? edge.sameColumnBend : Math.max(edge.minBend, Math.abs(toX - fromX) / 2) * (isLeftwards ? -1 : 1);
  const bendBack = isSameColumn ? -bend : bend;
  return {
    d: `M${fromX},${fromY} C${fromX + bend},${fromY} ${toX - bendBack},${toY} ${toX},${toY}`,
    cx: toX,
    cy: toY,
  };
};
