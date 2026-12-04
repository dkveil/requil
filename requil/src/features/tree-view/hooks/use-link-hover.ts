import { useEffect, type RefObject } from 'react';

const HOVER_CLASS = 'bp-link-hover';
const NODE_SELECTOR = '[data-node]';

const linksOf = (layer: HTMLElement, id: string) => {
  const escaped = CSS.escape(id);
  return [...layer.querySelectorAll(`.bp-link[data-from="${escaped}"], .bp-link[data-to="${escaped}"]`)];
};

export const useLinkHover = (layerRef: RefObject<HTMLElement | null>, isActive: boolean) => {
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !isActive) return;
    let lit: Element[] = [];
    const clear = () => {
      lit.forEach((element) => element.classList.remove(HOVER_CLASS));
      lit = [];
    };
    const handleOver = (event: PointerEvent) => {
      const node = event.target instanceof Element ? event.target.closest<HTMLElement>(NODE_SELECTOR) : null;
      clear();
      const id = node?.dataset.node;
      if (!id) return;
      lit = linksOf(layer, id);
      lit.forEach((element) => element.classList.add(HOVER_CLASS));
    };
    layer.addEventListener('pointerover', handleOver);
    layer.addEventListener('pointerleave', clear);
    return () => {
      layer.removeEventListener('pointerover', handleOver);
      layer.removeEventListener('pointerleave', clear);
      clear();
    };
  }, [layerRef, isActive]);
};
