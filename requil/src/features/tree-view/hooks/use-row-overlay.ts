import { useCallback, useRef, useState } from 'react';
import { anchorBelow, type MenuAnchor } from '@shared/components';
import { focusIfConnected } from '@shared/lib/overlay';

export type RowOverlay = { name: 'menu'; entryId: string; anchor: MenuAnchor } | null;

export const useRowOverlay = () => {
  const [overlay, setOverlay] = useState<RowOverlay>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const close = useCallback(() => setOverlay(null), []);
  const closeToTrigger = useCallback(() => {
    setOverlay(null);
    focusIfConnected(triggerRef.current);
  }, []);
  const toggleMenu = (entryId: string, trigger: HTMLElement) => {
    triggerRef.current = trigger;
    setOverlay((current) => (current?.name === 'menu' && current.entryId === entryId ? null : { name: 'menu', entryId, anchor: anchorBelow(trigger) }));
  };
  return { overlay, triggerRef, close, closeToTrigger, toggleMenu };
};

export type RowOverlayApi = ReturnType<typeof useRowOverlay>;
