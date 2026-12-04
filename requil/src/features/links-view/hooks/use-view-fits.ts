import { useEffect, useRef, type RefObject } from 'react';
import type { CanvasApi } from '@shared/components';

type UseViewFitsParams = {
  canvas: RefObject<CanvasApi | null>;
  viewId: string;
  isReady: boolean;
  depth: string;
  selected: number | null;
  hidden: string[];
  search: string;
  matchCount: number;
};

export const VISIBLE_NODES_SELECTOR = '.bp-lg-base .bp-lg-node:not([data-off]) .bp-lg-shape';
const MATCHED_NODES_SELECTOR = '.bp-lg-focus .bp-lg-node .bp-lg-shape';
const SEARCH_FIT_DELAY_MS = 320;
const FIT_MAX_ZOOM = 1.6;
const FIT_PAD_PX = 80;

const RIGHT_PANELS_SELECTOR = '#bp-details';

const fittedViews = new Set<string>();

const rightPad = () => {
  const panels = [...document.querySelectorAll(RIGHT_PANELS_SELECTOR)].map((panel) => panel.getBoundingClientRect());
  const covered = panels.filter((rect) => rect.left > window.innerWidth / 2).map((rect) => window.innerWidth - rect.left + FIT_PAD_PX / 2);
  return Math.max(FIT_PAD_PX, ...covered);
};

export const fitNodes = (canvas: CanvasApi | null, selector: string, animate = true) =>
  canvas?.fit({ selector, animate, maxZoom: FIT_MAX_ZOOM, padLeft: FIT_PAD_PX, padRight: rightPad() });

export const useViewFits = ({ canvas, viewId, isReady, depth, selected, hidden, search, matchCount }: UseViewFitsParams) => {
  const filterKey = `${depth}|${depth === 'all' ? '' : String(selected)}|${hidden.join(',')}`;
  const lastFilter = useRef(filterKey);

  useEffect(() => {
    if (!isReady || fittedViews.has(viewId)) return;
    fittedViews.add(viewId);
    fitNodes(canvas.current, VISIBLE_NODES_SELECTOR, false);
  }, [canvas, viewId, isReady]);

  useEffect(() => {
    if (!isReady || lastFilter.current === filterKey) return;
    lastFilter.current = filterKey;
    const frame = requestAnimationFrame(() => fitNodes(canvas.current, VISIBLE_NODES_SELECTOR));
    return () => cancelAnimationFrame(frame);
  }, [canvas, isReady, filterKey]);

  useEffect(() => {
    if (!isReady || !search.trim() || !matchCount) return;
    const timer = window.setTimeout(() => fitNodes(canvas.current, MATCHED_NODES_SELECTOR), SEARCH_FIT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [canvas, isReady, search, matchCount]);
};
