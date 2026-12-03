import type { CardGeometry, EdgeGeometry } from '@core/views';
import type { EdgeShape, EdgeSpec } from '../model/graph-model.types';
import { edgePath } from '../model/edge-path';
import { cardElements, findRow } from './card-elements';

type MeasureEdgesParams = {
  layer: HTMLElement;
  specs: EdgeSpec[];
  card: CardGeometry;
  edge: EdgeGeometry;
};

const HALF = 2;

export const measureEdges = ({ layer, specs, card, edge }: MeasureEdgesParams): EdgeShape[] => {
  const cards = cardElements(layer);
  return specs.flatMap((spec) => {
    const source = cards.get(spec.sourceId);
    const target = cards.get(spec.targetId);
    if (!source || !target) return [];
    const row = findRow(source, spec.rowAttribute, spec.sourceRow);
    const fromY = source.offsetTop + (row ? row.offsetTop + row.offsetHeight / HALF : card.anchorY);
    const shape = edgePath({
      source: { left: source.offsetLeft, top: source.offsetTop },
      target: { left: target.offsetLeft, top: target.offsetTop },
      fromY,
      card,
      edge,
    });
    return [{ ...shape, className: spec.className, by: spec.by }];
  });
};
