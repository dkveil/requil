import type { CSSProperties, RefObject } from 'react';
import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import type { FullTreeLayout } from '../model/layout-full';
import { unbuiltProps } from '../model/plan-props';
import { outsideProps } from '../model/spotlight';
import type { VisibleEntry } from '../model/tree-structure';
import { LinkEdge } from './link-edge';
import { StepCard } from './step-card';
import { useTreeViewContext } from './tree-view-context';

type FullTreeProps = {
  treeRef: RefObject<HTMLDivElement | null>;
  roots: TreeNode[];
  entries: VisibleEntry[];
  layout: FullTreeLayout | null;
};

export const FullTree = ({ treeRef, roots, entries, layout }: FullTreeProps) => {
  const { model, spot, marks } = useTreeViewContext();
  return (
    <div className="bp-tree" ref={treeRef} style={layout ? { width: layout.width, height: layout.height } : undefined}>
      <svg>
        {layout?.links.map((shape) => (
          <LinkEdge key={shape.link.via.id} shape={shape} selected="" />
        ))}
        {layout?.edges.map((edge, index) => (
          <g
            key={index}
            className={cn(edge.isCrossing && 'bp-crossing', edge.isToRef && 'bp-to-ref') || undefined}
            style={edge.isCrossing ? ({ '--app': edge.color } as CSSProperties) : undefined}
            {...outsideProps(spot, edge.fromId, edge.toId)}
            {...unbuiltProps(marks, edge.toId)}
          >
            <path d={edge.d} />
            <path d={edge.head} />
            {edge.label && (
              <text x={edge.label.x} y={edge.label.y} textAnchor="end">
                {edge.label.text}
              </text>
            )}
          </g>
        ))}
      </svg>
      {roots.map((root) => {
        const top = layout?.headings.get(root.id);
        return (
          <h1 key={root.id} className="bp-group" data-heading={root.id} style={top != null ? { top } : undefined} {...outsideProps(spot, root.id)}>
            {model.heading(root)}
          </h1>
        );
      })}
      {entries.map(({ node }) => (
        <StepCard key={node.id} node={node} position={layout?.positions.get(node.id)} />
      ))}
    </div>
  );
};
