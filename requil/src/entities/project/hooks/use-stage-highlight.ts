import { useMemo } from 'react';
import { createStageHighlight, type StageHighlight } from '@core/concepts';
import { useProjectStore } from '../model/project-store';

const NO_CONCEPTS: never[] = [];

export const useLitStages = (): string[] => useProjectStore((state) => state.ui.litStages);

export const useStageHighlight = (): StageHighlight | null => {
  const concepts = useProjectStore((state) => state.bundle?.concepts ?? NO_CONCEPTS);
  const litStages = useLitStages();
  const isHovering = useProjectStore((state) => !!state.hoveredSwitch);
  const highlight = useMemo(() => createStageHighlight(concepts, litStages), [concepts, litStages]);
  return isHovering ? null : highlight;
};

export const useLitFeatures = (): ReadonlySet<string> | null => {
  const hovered = useProjectStore((state) => state.hoveredSwitch);
  const highlight = useStageHighlight();
  return useMemo(() => (hovered ? new Set([hovered]) : (highlight?.features ?? null)), [hovered, highlight]);
};
