import { useLayoutEffect } from 'react';

const LEGEND_SPACE_PROPERTY = '--bp-legend-space';

export const useLegendSpace = (legendId: string, isActive: boolean) => {
  useLayoutEffect(() => {
    const legend = document.getElementById(legendId);
    if (!isActive || !legend) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty(LEGEND_SPACE_PROPERTY, `${legend.offsetHeight}px`));
    observer.observe(legend);
    return () => {
      observer.disconnect();
      root.style.removeProperty(LEGEND_SPACE_PROPERTY);
      if (!root.getAttribute('style')) root.removeAttribute('style');
    };
  }, [legendId, isActive]);
};
