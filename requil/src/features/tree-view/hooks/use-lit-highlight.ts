import { useEffect, type RefObject } from 'react';
import { useLitFeatures } from '@entities/project';
import { LIT_CLASS } from '@shared/components';

const featureSelector = (features: ReadonlySet<string>) => [...features].map((feature) => `[data-feature="${CSS.escape(feature)}"]`).join(',');

export const useLitHighlight = (layerRef: RefObject<HTMLElement | null>) => {
  const features = useLitFeatures();
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !features?.size) return;
    const lit = [...layer.querySelectorAll(featureSelector(features))];
    lit.forEach((element) => element.classList.add(LIT_CLASS));
    return () => lit.forEach((element) => element.classList.remove(LIT_CLASS));
  });
};
