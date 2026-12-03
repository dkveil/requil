import { toUiState, useProjectStore } from '@entities/project';
import { getActiveCanvasView } from '@shared/components';
import type { BlueprintBridge } from './blueprint-bridge.types';

export const waitForPaint = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });

export const createBlueprintBridge = (): BlueprintBridge => ({
  ready: false,
  get projectId() {
    return useProjectStore.getState().projectId;
  },
  get state() {
    const { ui, switchState, layout } = useProjectStore.getState();
    return { ...toUiState(ui, switchState), layout };
  },
  get bundle() {
    return useProjectStore.getState().bundle;
  },
  get view() {
    return getActiveCanvasView();
  },
  applyState: async (partial) => {
    const { bundle, applySavedState } = useProjectStore.getState();
    if (!bundle) throw new Error('blueprint.applyState: project is not loaded');
    applySavedState(partial);
    await waitForPaint();
  },
  openProject: async (projectId) => {
    await useProjectStore.getState().openProject(projectId);
    await waitForPaint();
  },
});
