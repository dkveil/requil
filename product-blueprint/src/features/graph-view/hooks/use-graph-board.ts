import { useRef } from 'react';
import type { CanvasApi } from '@shared/components';
import type { GraphViewConfig } from '@core/views';
import { showDetails } from '@features/details';
import type { GraphNode } from '../model/graph-model.types';
import { useAutoLayout } from './use-auto-layout';
import { useCardDrag } from './use-card-drag';
import { useGraphEdges } from './use-graph-edges';
import { useGraphFocus } from './use-graph-focus';
import { useGraphModel } from './use-graph-model';
import { usePlaceUnplaced } from './use-place-unplaced';

export const useGraphBoard = (viewId: string, config: GraphViewConfig) => {
  const canvas = useRef<CanvasApi>(null);
  const layer = useRef<HTMLDivElement>(null);
  const { env, nodes, specs } = useGraphModel(viewId, config);
  const onCardClick = config.onCardClick === 'details' ? (node: GraphNode) => showDetails({ kind: node.kind, id: node.id }) : undefined;
  const { dragged, startDrag } = useCardDrag({ canvas, viewId, grid: config.card.grid, onCardClick });
  const edges = useGraphEdges({ layer, specs, config, revision: dragged });
  const arrange = useAutoLayout({ viewId, config, canvas, layer, nodes, specs });
  usePlaceUnplaced({ viewId, config, layer, nodes, specs });
  useGraphFocus({ viewId, config, canvas, layer, nodes });
  return { canvas, layer, env, nodes, edges, dragged, startDrag, arrange };
};
