import { useEffect, type RefObject } from 'react';
import type { CanvasApi } from '@shared/components';
import { zoomTierOf } from '../model/label-tiers';

const TIER_ATTRIBUTE = 'data-zt';

export const useZoomTier = (canvas: RefObject<CanvasApi | null>, svg: RefObject<SVGSVGElement | null>, isReady: boolean) => {
  useEffect(() => {
    const api = canvas.current;
    if (!api || !isReady) return;
    let current = '';
    return api.onViewChange((view) => {
      const tier = String(zoomTierOf(view.z));
      if (tier === current || !svg.current) return;
      current = tier;
      svg.current.setAttribute(TIER_ATTRIBUTE, tier);
    });
  }, [canvas, svg, isReady]);
};
