import { useEffect, type RefObject } from 'react';

const MENU_ITEM_SELECTOR = '[role^="menuitem"], [role="radio"][aria-checked="true"]';
const INITIAL_ITEM_SELECTOR = '[role^="menuitem"][data-bp-initial]';

const STEP_BY_KEY: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

const menuItems = (menu: HTMLElement) => [...menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR)];

export const menuStepIndex = (key: string, current: number, count: number): number | null => {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = STEP_BY_KEY[key];
  if (!step) return null;
  return current < 0 ? (step > 0 ? 0 : count - 1) : (current + step + count) % count;
};

export const useMenuKeyboard = (isOpen: boolean, menuRef: RefObject<HTMLElement | null>, onTabOut: () => void) => {
  useEffect(() => {
    const menu = menuRef.current;
    if (!isOpen || !menu) return;
    const initial = menu.querySelector<HTMLElement>(INITIAL_ITEM_SELECTOR) ?? menuItems(menu)[0];
    initial?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Tab') {
        onTabOut();
        return;
      }
      const items = menuItems(menu);
      const active = document.activeElement;
      const index = menuStepIndex(event.key, items.findIndex((item) => item === active), items.length);
      if (index == null) return;
      event.preventDefault();
      items[index]?.focus();
    };
    menu.addEventListener('keydown', handleKeyDown);
    return () => menu.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, menuRef, onTabOut]);
};
