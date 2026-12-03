import { useLayoutEffect } from 'react';

export const useBodyClass = (className: string, isActive: boolean) => {
  useLayoutEffect(() => {
    if (!isActive) return;
    document.body.classList.add(className);
    return () => document.body.classList.remove(className);
  }, [className, isActive]);
};
