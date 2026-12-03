import { useEffect, type RefObject } from 'react';
import { useHoveredSwitch } from '@entities/project';
import { LIT_CLASS } from '@shared/components';

export const useHoverHighlight = (layerRef: RefObject<HTMLElement | null>) => {
  const hovered = useHoveredSwitch();
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !hovered) return;
    const lit = [...layer.querySelectorAll(`[data-feature="${CSS.escape(hovered)}"]`)];
    lit.forEach((element) => element.classList.add(LIT_CLASS));
    return () => lit.forEach((element) => element.classList.remove(LIT_CLASS));
  });
};
