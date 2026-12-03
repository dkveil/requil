import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useProjectActions } from '@entities/project';
import type { GraphViewConfig } from '@core/views';
import { cardElements, templateCardWidths } from '../dom/card-elements';
import type { EdgeSpec, GraphNode } from '../model/graph-model.types';
import { neighborLinks, satellitesOf, treeLinks } from '../model/layout-links';
import { placeUnplaced, type CardSize } from '../model/place-unplaced';

type UsePlaceUnplacedParams = {
  viewId: string;
  config: GraphViewConfig;
  layer: RefObject<HTMLDivElement | null>;
  nodes: GraphNode[];
  specs: EdgeSpec[];
};

export const usePlaceUnplaced = ({ viewId, config, layer, nodes, specs }: UsePlaceUnplacedParams) => {
  const { setPositions } = useProjectActions();
  const isDone = useRef(false);

  useLayoutEffect(() => {
    const settings = config.autoLayout;
    if (isDone.current || !settings || !layer.current || !nodes.length) return;
    const cards = cardElements(layer.current);
    if (!cards.size) return;
    isDone.current = true;
    const sizes: Record<string, CardSize> = Object.fromEntries(
      nodes.map((node) => [node.domId, { width: cards.get(node.domId)?.offsetWidth ?? 0, height: cards.get(node.domId)?.offsetHeight ?? 0 }]),
    );
    const { grid } = config.card;
    const placed = placeUnplaced({
      nodes: nodes.filter((node) => cards.has(node.domId)),
      sizes,
      widths: templateCardWidths(cards),
      links: treeLinks(specs),
      neighbors: neighborLinks(specs),
      satellites: satellitesOf(nodes, specs),
      config: settings,
      snap: (value) => Math.round(value / grid) * grid,
      snapUp: (value) => Math.ceil(value / grid) * grid,
    });
    if (Object.keys(placed).length) setPositions(viewId, placed);
  }, [viewId, config, layer, nodes, specs, setPositions]);
};
