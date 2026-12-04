import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import { layoutDiagram } from '../model/layout-diagram';
import { readValue } from '../model/read-value';
import { outsideProps } from '../model/spotlight';
import type { VisibleEntry } from '../model/tree-structure';
import { DiagramEdge } from './diagram-edge';
import { DiagramNode } from './diagram-node';
import { useTreeViewContext } from './tree-view-context';

type CompactDiagramProps = {
  roots: TreeNode[];
  entries: VisibleEntry[];
  selected: string;
  showThumbs: boolean;
  headingOf: (root: TreeNode) => string;
};

export const CompactDiagram = ({ roots, entries, selected, showThumbs, headingOf }: CompactDiagramProps) => {
  const { model, spot } = useTreeViewContext();
  const { config } = model;
  const screenField = config.screen?.field;
  const hasThumb = (node: TreeNode) => showThumbs && !!screenField && !!readValue(node.data, screenField);
  const layout = layoutDiagram({ roots, items: entries, visibleChildren: model.visibleChildren, hasThumb, layout: config.compact });
  return (
    <div className={cn('bp-diagram', !!selected && 'bp-dim')} style={{ width: layout.width, height: layout.height }}>
      <svg>
        {entries.map(({ node, parent }) =>
          parent ? (
            <DiagramEdge
              key={`${parent.id}>${node.id}`}
              parent={parent}
              node={node}
              from={layout.positionOf(parent)}
              to={layout.positionOf(node)}
              selected={selected}
            />
          ) : null,
        )}
      </svg>
      {roots.map((root) => {
        const position = layout.positionOf(root);
        return (
          <h1 key={root.id} style={{ left: position.x, top: position.y - config.compact.headingLift }} {...outsideProps(spot, root.id)}>
            {headingOf(root)}
          </h1>
        );
      })}
      {entries.map(({ node }) => (
        <DiagramNode key={node.id} node={node} position={layout.positionOf(node)} isSelected={node.id === selected} showThumbs={showThumbs} />
      ))}
    </div>
  );
};
