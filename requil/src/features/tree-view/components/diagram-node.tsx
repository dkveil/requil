import type { CSSProperties } from 'react';
import { LinkIcons } from '@shared/components';
import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import type { DiagramPosition } from '../model/layout-diagram';
import { readText, readValue } from '../model/read-value';
import { outsideProps } from '../model/spotlight';
import { DiagramAttachments } from './diagram-attachments';
import { useTreeViewContext } from './tree-view-context';

type DiagramNodeProps = { node: TreeNode; position: DiagramPosition; isSelected: boolean; showThumbs: boolean };

export const DiagramNode = ({ node, position, isSelected, showThumbs }: DiagramNodeProps) => {
  const { model, spot, exits } = useTreeViewContext();
  const { config } = model;
  const variant = model.variantOf(node);
  const isOutside = model.isOutside(node);
  const condition = model.conditionOf(node.data);
  const className = cn(
    'bp-node',
    !!config.variant && `bp-k-${variant}`,
    isOutside && 'bp-outside',
    !!condition && 'bp-feature',
    isSelected && 'bp-sel',
  );
  const style = { left: position.x, top: position.y, '--app': model.nodeColor(node) } as CSSProperties;
  const outside = { ...outsideProps(spot, node.id), ...(exits.has(node.id) && { 'data-bp-exit': '' }) };
  if (model.isRef(node)) {
    return (
      <button className={className} data-node={node.id} data-goto={model.gotoOf(node)} style={style} {...outside}>
        <span>
          <em>{config.labels.transition}</em>
          {model.anchorName(model.gotoOf(node))}
        </span>
      </button>
    );
  }
  const links = model.linksOf(node);
  const linkIcons = links.length ? (
    <span className="bp-node-links" style={{ left: position.x + config.compact.nodeWidth, top: position.y }} {...outside}>
      <LinkIcons links={links} />
    </span>
  ) : null;
  if (config.variant?.diamond.includes(variant)) {
    return (
      <>
        <button className={className} data-node={node.id} data-feature={condition || undefined} style={style} {...outside}>
          <span className="bp-diamond" />
          <span className="bp-label">{model.title(node)}</span>
        </button>
        {linkIcons}
      </>
    );
  }
  const screen = config.screen ? readValue(node.data, config.screen.field) : null;
  const screenTitle = config.screen?.title ? readText(screen, config.screen.title) : '';
  const label = config.variant ? model.variantLabel(variant) : model.caption(node);
  return (
    <>
      <button className={className} data-node={node.id} data-feature={condition || undefined} style={style} {...outside}>
        <span>
          <em>
            {label}
            {isOutside && ` · ${model.nodeGroup(node).name}`}
          </em>
          {model.title(node)}
          {!!screen && <small>{screenTitle}</small>}
        </span>
      </button>
      {linkIcons}
      <DiagramAttachments node={node} position={position} hasThumb={showThumbs && !!screen} isOutside={isOutside} />
    </>
  );
};
