import { useCallback } from 'react';
import { usePanelPosition, useProjectActions, useProjectStore } from '@entities/project';
import { useDraggablePanel, type DraggablePanel, type PanelPosition } from '@shared/lib/draggable-panel';
import '../floating-panels.css';

const withoutPanel = (panels: Record<string, PanelPosition>, panelId: string) =>
  Object.fromEntries(Object.entries(panels).filter(([id]) => id !== panelId));

export const useFloatingPanel = (panelId: string): DraggablePanel => {
  const position = usePanelPosition(panelId);
  const { setUi } = useProjectActions();
  const handlePositionChange = useCallback(
    (id: string, next: PanelPosition | null) => {
      const { panels } = useProjectStore.getState().ui;
      setUi({ panels: next ? { ...panels, [id]: next } : withoutPanel(panels, id) });
    },
    [setUi],
  );
  return useDraggablePanel({ panelId, position, onPositionChange: handlePositionChange });
};
