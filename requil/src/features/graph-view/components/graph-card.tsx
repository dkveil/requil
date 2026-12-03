import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import type { Position } from '@core/model';
import { LIT_CLASS } from '@shared/components';
import { CARD_CLASS, DRAGGING_CLASS, FEATURE_CLASS, joinClasses, prefixClasses } from '../model/graph-classes';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { cardTemplateKey, htmlCardOf } from '../model/card-templates';
import { nodeColor } from '../model/node-relations';
import { CardBody } from './card-body';
import { CardKindStrip } from './card-kind-strip';

type GraphCardProps = {
  env: GraphEnv;
  node: GraphNode;
  position: Position;
  isDragging: boolean;
  onDragStart: (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => void;
};

const STATE_KEY = 'state';
const ACCENT_VAR = '--bp-accent';
const ACCENTED_CLASS = 'bp-accented';

const cardStyle = (env: GraphEnv, node: GraphNode, position: Position): CSSProperties => {
  const color = node.config.color ? nodeColor(env, node.config.color, node.id) : '';
  const variable = color && node.config.color ? { [node.config.color.cssVar]: color } : {};
  const accent = node.config.accent ? { [ACCENT_VAR]: node.config.accent } : {};
  const width = htmlCardOf(node.config)?.width;
  return { ...variable, ...accent, left: position.x, top: position.y, ...(width ? { width } : {}) } as CSSProperties;
};

const stateOf = (node: GraphNode) => {
  const state = node.data[STATE_KEY];
  return typeof state === 'string' && state ? state : undefined;
};

const templateKeyOf = (node: GraphNode) => {
  const card = htmlCardOf(node.config);
  return card ? cardTemplateKey(card.template) : undefined;
};

export const GraphCard = ({ env, node, position, isDragging, onDragStart }: GraphCardProps) => (
  <article
    className={joinClasses(
      CARD_CLASS,
      prefixClasses(node.config.className),
      !!node.config.accent && ACCENTED_CLASS,
      node.addedBy && FEATURE_CLASS,
      !!node.addedBy && node.addedBy === env.litSwitch && LIT_CLASS,
      isDragging && DRAGGING_CLASS,
    )}
    data-id={node.domId}
    data-feature={node.addedBy || undefined}
    data-bp-canvas-item=""
    data-bp-state={stateOf(node)}
    data-bp-card-template={templateKeyOf(node)}
    style={cardStyle(env, node, position)}
    onPointerDown={(event) => onDragStart(node, event)}
  >
    <CardKindStrip env={env} node={node} />
    <CardBody env={env} node={node} />
  </article>
);
