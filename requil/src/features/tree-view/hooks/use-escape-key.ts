import { useEffect, useEffectEvent } from 'react';
import { isTypingTarget, useShellOverlays } from '@features/shortcuts';

const BLOCKING_SELECTOR = '[aria-modal="true"], [role="dialog"], [role="menu"], .bp-project-menu';

const isBlocked = (event: KeyboardEvent) => {
  if (event.defaultPrevented || isTypingTarget(event.target) || useShellOverlays.getState().overlay) return true;
  const active = document.activeElement;
  return !!document.querySelector('[aria-modal="true"]') || (active instanceof Element && !!active.closest(BLOCKING_SELECTOR));
};

export const useEscapeKey = (isActive: boolean, onEscape: () => void) => {
  const handleEscape = useEffectEvent(onEscape);
  useEffect(() => {
    if (!isActive) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isBlocked(event)) return;
      handleEscape();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive]);
};
