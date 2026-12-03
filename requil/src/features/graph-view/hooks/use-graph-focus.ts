import { useEffect, type RefObject } from 'react';
import { usePendingFocus, useProjectActions } from '@entities/project';
import { flashElement, type CanvasApi } from '@shared/components';
import type { GraphViewConfig } from '@core/views';
import { cardElements, cardWidth } from '../dom/card-elements';
import { nodeConfigOf, nodeDomId } from '../model/build-graph-nodes';
import type { GraphNode } from '../model/graph-model.types';

type UseGraphFocusParams = {
  viewId: string;
  config: GraphViewConfig;
  canvas: RefObject<CanvasApi | null>;
  layer: RefObject<HTMLDivElement | null>;
  nodes: GraphNode[];
};

export const useGraphFocus = ({ viewId, config, canvas, layer, nodes }: UseGraphFocusParams) => {
  const focus = usePendingFocus(viewId);
  const { consumeFocus } = useProjectActions();

  useEffect(() => {
    if (!focus) return;
    consumeFocus(focus.seq);
    const nodeConfig = nodeConfigOf(config, focus.kind);
    const element = nodeConfig && layer.current ? cardElements(layer.current).get(nodeDomId(nodeConfig, focus.id)) : undefined;
    if (!element) return;
    canvas.current?.centerOn({
      x: element.offsetLeft,
      y: element.offsetTop,
      width: cardWidth(element, config.card.width),
      zoom: config.focus.zoom,
      screenY: config.focus.screenY,
    });
    flashElement(element);
  }, [focus, consumeFocus, config, canvas, layer, nodes]);
};
