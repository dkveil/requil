import { useCallback, useRef, useState } from 'react';
import { anchorBelow, type MenuAnchor } from '@shared/components';

export const useMoveMenu = () => {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);

  const openMenu = useCallback(() => {
    if (triggerRef.current) setAnchor(anchorBelow(triggerRef.current));
  }, []);

  const closeMenu = useCallback(() => setAnchor(null), []);

  const returnFocus = useCallback(() => {
    setAnchor(null);
    triggerRef.current?.closest<HTMLElement>('[data-bp-card]')?.focus();
  }, []);

  return { triggerRef, anchor, openMenu, closeMenu, returnFocus };
};
