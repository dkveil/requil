import type { CSSProperties } from 'react';
import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import { diagramEdgeShape, type DiagramPosition } from '../model/layout-diagram';
import { unbuiltProps } from '../model/plan-props';
import { outsideProps } from '../model/spotlight';
import { useTreeViewContext } from './tree-view-context';

type DiagramEdgeProps = { parent: TreeNode; node: TreeNode; from: DiagramPosition; to: DiagramPosition; selected: string };

const LABEL_RADIUS_PX = 4;

export const DiagramEdge = ({ parent, node, from, to, selected }: DiagramEdgeProps) => {
  const { model, spot, marks } = useTreeViewContext();
  const label = model.edgeLabel(node);
  const shape = diagramEdgeShape(from, to, label, model.config.compact);
  const isToRef = model.isRef(node);
  const isCrossing = !isToRef && model.groupIdOf(parent) !== model.groupIdOf(node);
  const isHighlighted = !!selected && (parent.id === selected || node.id === selected);
  return (
    <g
      className={cn('bp-edge', isCrossing && 'bp-crossing', isToRef && 'bp-to-ref', isHighlighted && 'bp-hi')}
      data-from={parent.id}
      data-to={node.id}
      style={isCrossing ? ({ '--app': model.nodeColor(node) } as CSSProperties) : undefined}
      {...outsideProps(spot, parent.id, node.id)}
      {...unbuiltProps(marks, node.id)}
    >
      <path d={shape.d} />
      <path className="bp-head" d={shape.head} />
      {shape.label && (
        <>
          <rect x={shape.label.rectX} y={shape.label.rectY} width={shape.label.width} height={shape.label.height} rx={LABEL_RADIUS_PX} />
          <text x={shape.label.textX} y={shape.label.textY} textAnchor="middle">
            {label}
          </text>
        </>
      )}
    </g>
  );
};
