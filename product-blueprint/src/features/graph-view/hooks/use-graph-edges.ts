import { useLayoutEffect, useState, type RefObject } from 'react';
import type { GraphViewConfig } from '@core/views';
import { measureEdges } from '../dom/measure-edges';
import type { EdgeShape, EdgeSpec } from '../model/graph-model.types';

type UseGraphEdgesParams = {
  layer: RefObject<HTMLDivElement | null>;
  specs: EdgeSpec[];
  config: GraphViewConfig;
  revision: unknown;
};

const isSameShapes = (left: EdgeShape[], right: EdgeShape[]) => JSON.stringify(left) === JSON.stringify(right);

export const useGraphEdges = ({ layer, specs, config, revision }: UseGraphEdgesParams): EdgeShape[] => {
  const [edges, setEdges] = useState<EdgeShape[]>([]);

  useLayoutEffect(() => {
    const element = layer.current;
    if (!element) return;
    const next = measureEdges({ layer: element, specs, card: config.card, edge: config.edge });
    setEdges((current) => (isSameShapes(current, next) ? current : next));
  }, [layer, specs, config, revision]);

  return edges;
};
