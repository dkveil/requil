import { useCallback, useEffect, useRef, useState } from 'react';

export type PreviewAnchor = { left: number; top: number; placement: 'below' | 'above' };

const PREVIEW_DELAY_MS = 380;
const PREVIEW_GAP_PX = 6;
const PREVIEW_WIDTH_PX = 300;
const PREVIEW_HEIGHT_PX = 120;
const VIEWPORT_MARGIN_PX = 12;

const anchorFor = (element: HTMLElement): PreviewAnchor => {
  const rect = element.getBoundingClientRect();
  const left = Math.max(VIEWPORT_MARGIN_PX, Math.min(rect.left, window.innerWidth - PREVIEW_WIDTH_PX - VIEWPORT_MARGIN_PX));
  const fitsBelow = rect.bottom + PREVIEW_GAP_PX + PREVIEW_HEIGHT_PX < window.innerHeight;
  return fitsBelow ? { left, top: rect.bottom + PREVIEW_GAP_PX, placement: 'below' } : { left, top: rect.top - PREVIEW_GAP_PX, placement: 'above' };
};

export const useLinkPreview = () => {
  const [anchor, setAnchor] = useState<PreviewAnchor | null>(null);
  const timer = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const hide = useCallback(() => {
    cancel();
    setAnchor(null);
  }, [cancel]);

  const show = useCallback(
    (element: HTMLElement) => {
      cancel();
      timer.current = window.setTimeout(() => setAnchor(anchorFor(element)), PREVIEW_DELAY_MS);
    },
    [cancel],
  );

  useEffect(() => {
    if (!anchor) return;
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [anchor, hide]);

  useEffect(() => cancel, [cancel]);

  return { anchor, show, hide };
};
