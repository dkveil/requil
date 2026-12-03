import { useLayoutEffect } from 'react';

export const useBodyClass = (className: string, isActive: boolean) => {
  useLayoutEffect(() => {
    document.body.classList.toggle(className, isActive);
    return () => document.body.classList.remove(className);
  }, [className, isActive]);
};
