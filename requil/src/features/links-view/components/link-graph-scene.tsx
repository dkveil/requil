import { useMemo, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type Ref } from 'react';
import { cn } from '@shared/lib/cn';
import { useFocusLabels } from '../hooks/use-focus-labels';
import { buildEdgePaths, EDGE_TYPES, edgeSegment } from '../model/edge-paths';
import type { LayoutPositions } from '../model/force-layout';
import type { FocusLabel } from '../model/focus-labels';
import type { GraphFocus } from '../model/graph-focus';
import type { LinkGraph } from '../model/link-graph.types';
import { LinkNodeMark } from './link-node-mark';

export type SceneHandlers = {
  onHover?: (position: number | null) => void;
  onNodePointerDown?: (position: number, event: ReactPointerEvent<SVGSVGElement>) => void;
  onNodeClick?: (position: number) => void;
};

type LinkGraphSceneProps = SceneHandlers & {
  graph: LinkGraph;
  positions: LayoutPositions;
  visible: Uint8Array;
  tiers: Uint8Array | null;
  focus: GraphFocus | null;
  selected: number | null;
  dragged: number | null;
  filterKey: string;
  labelUnit: number;
  baseLabels?: Map<number, FocusLabel> | null;
  className?: string;
  viewBox?: string;
  style?: CSSProperties;
  svgRef?: Ref<SVGSVGElement>;
};

const NODE_SELECTOR = '[data-node]';

const nodeAt = (target: EventTarget | null): number | null => {
  const element = target instanceof Element ? target.closest(NODE_SELECTOR) : null;
  const value = element?.getAttribute('data-node');
  return value == null ? null : Number(value);
};

export const LinkGraphScene = ({ graph, positions, visible, tiers, focus, selected, dragged, filterKey, labelUnit, baseLabels, className, viewBox, style, svgRef, ...handlers }: LinkGraphSceneProps) => {
  const paths = useMemo(
    () => buildEdgePaths(graph, positions, (edge) => !!visible[edge.source] && !!visible[edge.target]),
    [graph, positions, visible],
  );
  const { labels, members } = useFocusLabels(graph, positions, focus, labelUnit);
  const handleOver = (event: ReactPointerEvent<SVGSVGElement>) => handlers.onHover?.(nodeAt(event.target));
  const handleOut = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (nodeAt(event.relatedTarget) == null) handlers.onHover?.(null);
  };
  const handleDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    const position = nodeAt(event.target);
    if (position != null) handlers.onNodePointerDown?.(position, event);
  };
  const handleClick = (event: ReactMouseEvent<SVGSVGElement>) => {
    const position = nodeAt(event.target);
    if (position != null) handlers.onNodeClick?.(position);
  };
  return (
    <svg
      ref={svgRef}
      className={cn('bp-lg', className ?? null)}
      viewBox={viewBox}
      style={style}
      data-dim={focus?.isDimming ? '' : undefined}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onPointerDown={handleDown}
      onClick={handleClick}
    >
      <g className="bp-lg-base">
        <g key={filterKey} className="bp-lg-edges">
          {EDGE_TYPES.map((type) => (paths[type] ? <path key={type} data-type={type} d={paths[type]} /> : null))}
        </g>
        <g className="bp-lg-nodes">
          {graph.nodes.map((node, position) => {
            const point = positions[node.address];
            if (!point) return null;
            return (
              <LinkNodeMark
                key={node.address}
                position={position}
                address={node.address}
                x={point[0]}
                y={point[1]}
                radius={node.radius}
                shape={node.shape}
                color={node.color}
                title={node.title}
                tier={tiers ? (tiers[position] ?? null) : null}
                isOff={!visible[position]}
                isDragged={dragged === position}
                isSelected={selected === position}
                isFocused={members.has(position)}
                label={baseLabels ? (baseLabels.get(position) ?? null) : undefined}
              />
            );
          })}
        </g>
      </g>
      {focus && (
        <g className="bp-lg-focus">
          <path className="bp-lg-focus-edges" d={focus.edges.map((edge) => edgeSegment(graph, positions, edge)).join('')} />
          {focus.nodes.map((position) => {
            const node = graph.nodes[position];
            const point = node ? positions[node.address] : null;
            if (!node || !point) return null;
            return (
              <LinkNodeMark
                key={node.address}
                position={position}
                address={node.address}
                x={point[0]}
                y={point[1]}
                radius={node.radius}
                shape={node.shape}
                color={node.color}
                title={node.title}
                tier={null}
                isDragged={dragged === position}
                isSelected={selected === position || focus.primary.has(position)}
                label={labels?.get(position) ?? null}
              />
            );
          })}
        </g>
      )}
    </svg>
  );
};
