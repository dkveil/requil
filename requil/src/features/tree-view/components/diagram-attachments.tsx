import type { CSSProperties } from 'react';
import { cn } from '@shared/lib/cn';
import type { TreeNode } from '../model/build-tree-nodes';
import type { DiagramPosition } from '../model/layout-diagram';
import { unbuiltProps } from '../model/plan-props';
import { outsideProps } from '../model/spotlight';
import { ScreenPreview } from './screen-preview';
import { useTreeViewContext } from './tree-view-context';

type DiagramAttachmentsProps = { node: TreeNode; position: DiagramPosition; hasThumb: boolean; isOutside: boolean };

export const DiagramAttachments = ({ node, position, hasThumb, isOutside }: DiagramAttachmentsProps) => {
  const { model, spot, marks } = useTreeViewContext();
  const outside = { ...outsideProps(spot, node.id), ...unbuiltProps(marks, node.id) };
  const layout = model.config.compact;
  const touched = model.touchedGroups(node);
  const thumbTop = position.y + layout.nodeHeight + layout.attachGap;
  const chipsTop = position.y + layout.nodeHeight + (hasThumb ? layout.thumbHeight + layout.thumbGap : layout.attachGap);
  const thumbStyle = { left: position.x, top: thumbTop, '--app': model.nodeColor(node) } as CSSProperties;
  return (
    <>
      {hasThumb && (
        <div className={cn('bp-thumb', isOutside && 'bp-outside')} style={thumbStyle} {...outside}>
          <div>
            <ScreenPreview node={node} />
          </div>
        </div>
      )}
      {touched.length > 0 && (
        <div className="bp-apps" style={{ left: position.x, top: chipsTop }} {...outside}>
          {touched.map((group) => (
            <i key={group.id} style={{ '--app': group.color } as CSSProperties}>
              {group.name}
            </i>
          ))}
        </div>
      )}
    </>
  );
};
