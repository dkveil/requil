import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { Position } from '@core/model';
import { linkFieldsOf } from '@core/data';
import { LinkIcons, LIT_CLASS } from '@shared/components';
import { CARD_CLASS, DRAGGING_CLASS, FEATURE_CLASS, isLitFeature, joinClasses, prefixClasses, stageColor, stageProps } from '../model/graph-classes';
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
  isLinkTarget?: boolean;
  linkLabel?: string | null;
  onDragStart: (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => void;
  onLinkStart?: (node: GraphNode, event: ReactPointerEvent<HTMLElement>) => void;
  onContextMenu?: (node: GraphNode, event: ReactMouseEvent<HTMLElement>) => void;
};

const STATE_KEY = 'state';
const ACCENT_VAR = '--bp-accent';
const ACCENTED_CLASS = 'bp-accented';
const LINK_TARGET_CLASS = 'bp-link-target';
const HANDLE_SELECTOR = '.bp-link-handle';

const isOnHandle = (target: EventTarget) => target instanceof Element && !!target.closest(HANDLE_SELECTOR);

const cardStyle = (env: GraphEnv, node: GraphNode, position: Position): CSSProperties => {
  const color = node.config.color ? nodeColor(env, node.config.color, node.id) : '';
  const variable = color && node.config.color ? { [node.config.color.cssVar]: color } : {};
  const accent = node.config.accent ? { [ACCENT_VAR]: node.config.accent } : {};
  const width = htmlCardOf(node.config)?.width;
  return { ...variable, ...accent, ...stageColor(env.lit, node.domId), left: position.x, top: position.y, ...(width ? { width } : {}) } as CSSProperties;
};

const stateOf = (node: GraphNode) => {
  const state = node.data[STATE_KEY];
  return typeof state === 'string' && state ? state : undefined;
};

const templateKeyOf = (node: GraphNode) => {
  const card = htmlCardOf(node.config);
  return card ? cardTemplateKey(card.template) : undefined;
};

export const GraphCard = ({ env, node, position, isDragging, isLinkTarget, linkLabel, onDragStart, onLinkStart, onContextMenu }: GraphCardProps) => (
  <article
    className={joinClasses(
      CARD_CLASS,
      prefixClasses(node.config.className),
      !!node.config.accent && ACCENTED_CLASS,
      node.addedBy && FEATURE_CLASS,
      isLitFeature(env.lit, node.addedBy) && LIT_CLASS,
      isDragging && DRAGGING_CLASS,
      isLinkTarget && LINK_TARGET_CLASS,
    )}
    data-id={node.domId}
    data-feature={node.addedBy || undefined}
    data-bp-canvas-item=""
    data-bp-state={stateOf(node)}
    data-bp-card-template={templateKeyOf(node)}
    {...stageProps(env.lit, node.domId)}
    style={cardStyle(env, node, position)}
    onPointerDown={(event) => {
      if (!isOnHandle(event.target)) onDragStart(node, event);
    }}
    onContextMenu={onContextMenu ? (event) => onContextMenu(node, event) : undefined}
  >
    <CardKindStrip env={env} node={node} />
    <CardBody env={env} node={node} />
    <LinkIcons className="bp-card-links" links={linkFieldsOf(env.bundle.kinds[node.kind], node.data)} />
    {linkLabel && onLinkStart && (
      <button type="button" className="bp-link-handle" title={linkLabel} aria-label={linkLabel} onPointerDown={(event) => onLinkStart(node, event)} />
    )}
  </article>
);
