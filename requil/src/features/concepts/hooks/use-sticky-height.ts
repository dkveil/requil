import { useLayoutEffect, useRef } from 'react';

export const useStickyHeight = <T extends HTMLElement>(property: string) => {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const host = element?.parentElement;
    if (!element || !host) return;
    const update = () => host.style.setProperty(property, `${element.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [property]);
  return ref;
};
