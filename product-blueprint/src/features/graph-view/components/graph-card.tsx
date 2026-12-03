import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { Position } from '@core/model';
import { LIT_CLASS } from '@shared/components';
import { CARD_CLASS, DRAGGING_CLASS, FEATURE_CLASS, joinClasses, prefixClasses } from '../model/graph-classes';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { nodeColor } from '../model/node-relations';
import { CardBody } from './card-body';

type GraphCardProps = {
  env: GraphEnv;
  node: GraphNode;
  position: Position;
  isDragging: boolean;
  onDragStart: (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => void;
};

const cardStyle = (env: GraphEnv, node: GraphNode, position: Position): CSSProperties => {
  const color = node.config.color ? nodeColor(env, node.config.color, node.id) : '';
  const variable = color && node.config.color ? { [node.config.color.cssVar]: color } : {};
  return { ...variable, left: position.x, top: position.y } as CSSProperties;
};

export const GraphCard = ({ env, node, position, isDragging, onDragStart }: GraphCardProps) => (
  <article
    className={joinClasses(
      CARD_CLASS,
      prefixClasses(node.config.className),
      node.addedBy && FEATURE_CLASS,
      !!node.addedBy && node.addedBy === env.litSwitch && LIT_CLASS,
      isDragging && DRAGGING_CLASS,
    )}
    data-id={node.domId}
    data-feature={node.addedBy || undefined}
    data-bp-canvas-item=""
    style={cardStyle(env, node, position)}
    onPointerDown={(event) => onDragStart(node, event)}
  >
    <CardBody env={env} node={node} />
  </article>
);
