import { useEffect, useState, type RefObject } from 'react';
import type { CanvasApi } from '@shared/components';
import { zoomTierOf } from '../model/label-tiers';

const TIER_ATTRIBUTE = 'data-zt';
const HOME_ZOOM = 1;

export const useZoomTier = (canvas: RefObject<CanvasApi | null>, svg: RefObject<SVGSVGElement | null>, isReady: boolean) => {
  const [tier, setTier] = useState(() => zoomTierOf(HOME_ZOOM));

  useEffect(() => {
    const api = canvas.current;
    if (!api || !isReady) return;
    let current = '';
    return api.onViewChange((view) => {
      const next = zoomTierOf(view.z);
      if (String(next) === current) return;
      current = String(next);
      setTier(next);
      svg.current?.setAttribute(TIER_ATTRIBUTE, current);
    });
  }, [canvas, svg, isReady]);

  return tier;
};
