import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@shared/lib/cn';
import { useDismiss, useMenuKeyboard, type DismissReason } from '@shared/lib/overlay';

export type MenuAnchor = { left: number; top: number };

type PopoverMenuProps = {
  label: string;
  anchor?: MenuAnchor;
  className?: string;
  triggerRef?: RefObject<HTMLElement | null>;
  onClose: () => void;
  onReturnFocus: () => void;
  children: ReactNode;
};

const MENU_GAP_PX = 6;
const MENU_MAX_WIDTH_PX = 360;
const VIEWPORT_MARGIN_PX = 16;

export const anchorBelow = (element: HTMLElement): MenuAnchor => {
  const rect = element.getBoundingClientRect();
  const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - MENU_MAX_WIDTH_PX - VIEWPORT_MARGIN_PX);
  return { left: Math.min(rect.left, maxLeft), top: rect.bottom + MENU_GAP_PX };
};

export const PopoverMenu = ({ label, anchor, className, triggerRef, onClose, onReturnFocus, children }: PopoverMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => (triggerRef ? [menuRef, triggerRef] : [menuRef]), [triggerRef]);
  const handleDismiss = useCallback((reason: DismissReason) => (reason === 'escape' ? onReturnFocus() : onClose()), [onClose, onReturnFocus]);
  useDismiss(true, refs, handleDismiss);
  useMenuKeyboard(true, menuRef, onReturnFocus);
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu || !anchor) return;
    const overflow = menu.getBoundingClientRect().bottom - (window.innerHeight - VIEWPORT_MARGIN_PX);
    if (overflow > 0) menu.style.top = `${Math.max(VIEWPORT_MARGIN_PX, anchor.top - overflow)}px`;
  }, [anchor]);
  return createPortal(
    <div ref={menuRef} className={cn('bp-menu', className ?? null)} role="menu" aria-label={label} style={anchor}>
      {children}
    </div>,
    document.body,
  );
};
