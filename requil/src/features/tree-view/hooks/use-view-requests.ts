import { useLayoutEffect, useState, type RefObject } from 'react';
import { flashElement, type CanvasApi, type FitOptions } from '@shared/components';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import { SPOTLIGHT_FIT_SELECTOR, SPOTLIGHT_MAX_ZOOM } from '../model/spotlight';

export type ViewRequest = { type: 'fit'; spot?: boolean; animate?: boolean } | { type: 'jump'; id: string };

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
      const options = { ...fitOptions(), ...(request.animate && { animate: true }) };
      canvasRef.current?.fit(request.spot ? { ...options, selector: SPOTLIGHT_FIT_SELECTOR, maxZoom: SPOTLIGHT_MAX_ZOOM } : options);
      return;
    }
    jumpTo(request.id);
  });

  return setRequest;
};
