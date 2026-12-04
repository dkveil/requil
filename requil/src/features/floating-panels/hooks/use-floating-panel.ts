import { useCallback } from 'react';
import { usePanelPosition, useProjectActions, useProjectStore } from '@entities/project';
import { useDraggablePanel, type DraggablePanel, type PanelPosition } from '@shared/lib/draggable-panel';
import { registerPanelElement } from '../model/panel-order';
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
  const draggable = useDraggablePanel({ panelId, position, onPositionChange: handlePositionChange });
  const { panelRef: placeRef } = draggable;
  const panelRef = useCallback(
    (panel: HTMLElement | null) => {
      if (!panel) return placeRef(null);
      const unregister = registerPanelElement(panelId, panel);
      const release = placeRef(panel);
      return () => {
        unregister();
        if (release) release();
        else placeRef(null);
      };
    },
    [panelId, placeRef],
  );
  return { ...draggable, panelRef };
};
