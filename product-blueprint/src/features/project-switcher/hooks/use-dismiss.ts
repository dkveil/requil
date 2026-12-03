import { useEffect, type RefObject } from 'react';

export type DismissReason = 'outside' | 'escape';

export const useDismiss = (isOpen: boolean, refs: RefObject<HTMLElement | null>[], onDismiss: (reason: DismissReason) => void) => {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && refs.some((ref) => ref.current?.contains(target))) return;
      onDismiss('outside');
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onDismiss('escape');
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, refs, onDismiss]);
};
