import { useMemo } from 'react';
import type { Position, ViewDef } from '@core/model';
import { useProjectStore } from '../model/project-store';
import type { ConceptReveal, DetailsTarget, PageTarget, PendingFocus, ShellUi } from '../model/project-store.types';

const EMPTY_RECORD: Record<string, never> = {};

export const useShellUi = (): ShellUi => useProjectStore((state) => state.ui);

export const useActiveViewId = (): string => useProjectStore((state) => state.ui.activeView);

export const useActiveView = (): ViewDef | null => {
  const views = useProjectStore((state) => state.bundle?.views);
  const activeView = useActiveViewId();
  return useMemo(() => views?.find((view) => view.id === activeView) ?? null, [views, activeView]);
};

export const useViewState = (viewId: string): Record<string, unknown> => useProjectStore((state) => state.ui.views[viewId] ?? EMPTY_RECORD);

export const usePanelPosition = (panelId: string): Position | null => useProjectStore((state) => state.ui.panels[panelId] ?? null);

export const usePositions = (viewId: string): Record<string, Position> =>
  useProjectStore((state) => state.layout[viewId]?.positions ?? EMPTY_RECORD);

export const useDetails = (): DetailsTarget => useProjectStore((state) => state.details);

export const useHoveredSwitch = (): string | null => useProjectStore((state) => state.hoveredSwitch);

export const usePendingFocus = (viewId: string): PendingFocus | null =>
  useProjectStore((state) => (state.pendingFocus?.view === viewId ? state.pendingFocus : null));

export const usePage = (): PageTarget | null => useProjectStore((state) => state.page);

export const useConceptReveal = (): ConceptReveal | null => useProjectStore((state) => state.conceptReveal);

export const useViewEpoch = (): number => useProjectStore((state) => state.viewEpoch);
