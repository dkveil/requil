import { useLayoutEffect, useState, type RefObject } from 'react';
import { flashElement, type CanvasApi, type FitOptions } from '@shared/components';
import type { TreeViewConfig } from '@core/views/tree-view.schema';

export type ViewRequest = { type: 'fit' } | { type: 'jump'; id: string };

type UseViewRequestsParams = {
  config: TreeViewConfig;
  canvasRef: RefObject<CanvasApi | null>;
  layerRef: RefObject<HTMLDivElement | null>;
  settledRef: RefObject<boolean>;
  isFull: boolean;
  indexOpen: boolean;
  fitOptions: () => FitOptions;
  onJumped: (id: string) => void;
};

const nodeSelector = (id: string) => `[data-node="${CSS.escape(id)}"]`;

export const useViewRequests = ({ config, canvasRef, layerRef, settledRef, isFull, indexOpen, fitOptions, onJumped }: UseViewRequestsParams) => {
  const [request, setRequest] = useState<ViewRequest | null>(null);

  const jumpTo = (id: string) => {
    const card = layerRef.current?.querySelector<HTMLElement>(nodeSelector(id));
    if (!card) return;
    const { viewport } = config;
    canvasRef.current?.centerOn({
      x: card.offsetLeft,
      y: card.offsetTop,
      minZoom: viewport.jumpMinZoom,
      screenX: (indexOpen ? viewport.indexPad : viewport.jumpOffset) + viewport.jumpShiftX,
      screenY: viewport.jumpScreenY,
    });
    if (isFull) flashElement(card);
    onJumped(isFull ? '' : id);
  };

  useLayoutEffect(() => {
    if (!request || !settledRef.current) return;
    setRequest(null);
    if (request.type === 'fit') {
      canvasRef.current?.fit(fitOptions());
      return;
    }
    jumpTo(request.id);
  });

  return setRequest;
};
