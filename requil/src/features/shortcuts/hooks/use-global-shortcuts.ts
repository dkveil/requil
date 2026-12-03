import { useEffect } from 'react';
import { isTypingTarget } from '../model/is-typing-target';
import { useShellOverlays, type ShellOverlay } from '../model/shell-overlays';

const PLAIN_KEY_OVERLAYS: Record<string, ShellOverlay> = { '/': 'palette', '?': 'shortcuts' };

const isPaletteChord = (event: KeyboardEvent) => (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'k';

export const useGlobalShortcuts = () => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { overlay, openOverlay, toggleOverlay } = useShellOverlays.getState();
      if (isPaletteChord(event)) {
        event.preventDefault();
        if (overlay === 'new-project') return;
        toggleOverlay('palette');
        return;
      }
      const target = PLAIN_KEY_OVERLAYS[event.key];
      if (!target || event.ctrlKey || event.metaKey || event.altKey || overlay || isTypingTarget(event.target)) return;
      if (document.querySelector('[aria-modal="true"], .bp-project-menu')) return;
      event.preventDefault();
      openOverlay(target);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);
};
