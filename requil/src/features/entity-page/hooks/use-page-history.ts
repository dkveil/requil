import { useEffect } from 'react';

import { type PageTarget, useProjectStore } from '@entities/project';

const PAGE_QUERY_PARAM = 'page';
const KIND_SEPARATOR = '/';

const readPageParam = (): PageTarget | null => {
  const value = new URLSearchParams(window.location.search).get(PAGE_QUERY_PARAM);
  const separator = value ? value.indexOf(KIND_SEPARATOR) : -1;
  return value && separator > 0 ? { kind: value.slice(0, separator), id: value.slice(separator + 1) } : null;
};

const formatPageParam = (target: PageTarget) => `${target.kind}${KIND_SEPARATOR}${target.id}`;

const writePageParam = (target: PageTarget | null) => {
  const url = new URL(window.location.href);
  const current = url.searchParams.get(PAGE_QUERY_PARAM);
  const next = target ? formatPageParam(target) : null;
  if (current === next) return;
  if (next) url.searchParams.set(PAGE_QUERY_PARAM, next);
  else url.searchParams.delete(PAGE_QUERY_PARAM);
  if (next) window.history.pushState(window.history.state, '', url);
  else window.history.replaceState(window.history.state, '', url);
};

const isSamePage = (left: PageTarget | null, right: PageTarget | null) =>
  left === right || (!!left && !!right && left.kind === right.kind && left.id === right.id);

export const usePageHistory = () => {
  useEffect(() => {
    let isRestoring = false;
    const restore = () => {
      isRestoring = true;
      const { page, openPage } = useProjectStore.getState();
      const requested = readPageParam();
      if (!isSamePage(page, requested)) openPage(requested);
      isRestoring = false;
    };
    const unsubscribe = useProjectStore.subscribe((state, previous) => {
      const isNewlyReady = state.status === 'ready' && (previous.status !== 'ready' || previous.projectId !== state.projectId);
      if (isNewlyReady) {
        restore();
        return;
      }
      if (state.page !== previous.page && !isRestoring && state.status === 'ready') writePageParam(state.page);
      if (state.projectId !== previous.projectId && previous.projectId && !state.page) writePageParam(null);
    });
    const handlePopState = () => {
      if (useProjectStore.getState().status === 'ready') restore();
    };
    window.addEventListener('popstate', handlePopState);
    if (useProjectStore.getState().status === 'ready') restore();
    return () => {
      unsubscribe();
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);
};
