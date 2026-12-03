import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useProjectActions, usePositions } from '@entities/project';
import type { CanvasApi } from '@shared/components';
import type { GraphViewConfig } from '@core/views';
import { cardElements, templateCardWidths } from '../dom/card-elements';
import { autoLayout } from '../model/auto-layout';
import type { EdgeSpec, GraphNode } from '../model/graph-model.types';
import { kindColumnsLayout } from '../model/kind-columns-layout';
import { neighborLinks, satellitesOf, treeLinks } from '../model/layout-links';
import { groupByKind } from '../model/place-unplaced';

type UseAutoLayoutParams = {
  viewId: string;
  config: GraphViewConfig;
  canvas: RefObject<CanvasApi | null>;
  layer: RefObject<HTMLDivElement | null>;
  nodes: GraphNode[];
  specs: EdgeSpec[];
};

export const useAutoLayout = ({ viewId, config, canvas, layer, nodes, specs }: UseAutoLayoutParams) => {
  const { replacePositions } = useProjectActions();
  const positions = usePositions(viewId);
  const isFitPending = useRef(false);

  useLayoutEffect(() => {
    if (!isFitPending.current) return;
    isFitPending.current = false;
    canvas.current?.fit();
  }, [positions, canvas]);

  return () => {
    const settings = config.autoLayout;
    if (!settings || !layer.current) return;
    const cards = cardElements(layer.current);
    const ids = nodes.map((node) => node.domId).filter((id) => cards.has(id));
    const heights = Object.fromEntries(ids.map((id) => [id, cards.get(id)?.offsetHeight ?? 0]));
    const widths = templateCardWidths(cards);
    const { grid } = config.card;
    const snap = (value: number) => Math.round(value / grid) * grid;
    const placed =
      settings.mode === 'kinds'
        ? kindColumnsLayout({ columns: groupByKind(nodes, new Set(ids)), heights, widths, links: neighborLinks(specs), config: settings, snap })
        : autoLayout({ ids, heights, widths, links: treeLinks(specs), satellites: satellitesOf(nodes, specs), config: settings, snap });
    isFitPending.current = true;
    replacePositions(viewId, placed);
  };
};
