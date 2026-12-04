import { useCallback, useState, type KeyboardEvent } from 'react';
import { useShellOverlays } from '@features/shortcuts';
import type { PaletteItem } from '../model/palette-item.types';
import { paletteOptionId } from '../model/palette-option-id';
import { usePaletteGroups } from './use-palette-groups';

const STEP_BY_KEY: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

export const useCommandPalette = () => {
  const [query, setQueryState] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const closeOverlay = useShellOverlays((store) => store.closeOverlay);
  const groups = usePaletteGroups(query);
  const items = groups.flatMap((group) => group.items);
  const active = items[Math.min(activeIndex, items.length - 1)] ?? null;

  const close = useCallback(() => closeOverlay('palette'), [closeOverlay]);

  const setQuery = (next: string) => {
    setQueryState(next);
    setActiveIndex(0);
  };

  const runItem = (item: PaletteItem, asPage = false) => {
    close();
    if (asPage && item.runAlt) item.runAlt();
    else item.run();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (active) runItem(active, event.shiftKey);
      return;
    }
    const step = STEP_BY_KEY[event.key];
    if (!step || !items.length) return;
    event.preventDefault();
    const current = active ? items.indexOf(active) : 0;
    const next = (current + step + items.length) % items.length;
    setActiveIndex(next);
    const option = items[next];
    if (option) requestAnimationFrame(() => document.getElementById(paletteOptionId(option))?.scrollIntoView({ block: 'nearest' }));
  };

  return { query, setQuery, groups, items, active, close, runItem, setActiveIndex, handleKeyDown };
};
