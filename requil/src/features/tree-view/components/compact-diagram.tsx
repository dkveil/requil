import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import { layoutDiagram } from '../model/layout-diagram';
import { layoutCompactLinks } from '../model/layout-diagram-links';
import { readValue } from '../model/read-value';
import { outsideProps } from '../model/spotlight';
import type { VisibleEntry } from '../model/tree-structure';
import { DiagramEdge } from './diagram-edge';
import { DiagramNode } from './diagram-node';
import { LinkEdge } from './link-edge';
import { useTreeViewContext } from './tree-view-context';

type CompactDiagramProps = {
  roots: TreeNode[];
  entries: VisibleEntry[];
  selected: string;
  showThumbs: boolean;
};

const NO_LINKS: never[] = [];

export const CompactDiagram = ({ roots, entries, selected, showThumbs }: CompactDiagramProps) => {
  const { model, spot } = useTreeViewContext();
  const { config, graph } = model;
  const screenField = config.screen?.field;
  const hasThumb = (node: TreeNode) => showThumbs && !!screenField && !!readValue(node.data, screenField);
  const layout = layoutDiagram({ roots, items: entries, visibleChildren: model.visibleChildren, hasThumb, layout: config.compact, columnOf: graph?.columnOf });
  const attaches = (node: TreeNode) => !model.isRef(node) && !config.variant?.diamond.includes(model.variantOf(node));
  const links = layoutCompactLinks({
    layout,
    links: graph?.links ?? NO_LINKS,
    roots,
    hasThumb: (node) => attaches(node) && hasThumb(node),
    chipNames: (node) => (!attaches(node) ? [] : model.touchedGroups(node).map((group) => group.name)),
    headingOf: model.heading,
    labelOf: model.edgeLabel,
    constants: config.compact,
  });
  return (
    <div className={cn('bp-diagram', !!selected && 'bp-dim')} style={{ width: layout.width, height: layout.height }}>
      <svg>
        {links.map((shape) => (
          <LinkEdge key={shape.link.via.id} shape={shape} selected={selected} />
        ))}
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
            {model.heading(root)}
          </h1>
        );
      })}
      {entries.map(({ node }) => (
        <DiagramNode key={node.id} node={node} position={layout.positionOf(node)} isSelected={node.id === selected} showThumbs={showThumbs} />
      ))}
    </div>
  );
};
