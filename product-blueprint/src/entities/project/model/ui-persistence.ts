import type { LayoutState, UiState } from '@core/model';
import { createSaveQueue } from '@shared/lib/create-save-queue';
import { putLayout, putUiState } from '../api/project-api';

const UI_SAVE_DELAY_MS = 300;

type SaveErrorListener = (message: string) => void;

let notifySaveError: SaveErrorListener = () => undefined;

const queue = createSaveQueue(UI_SAVE_DELAY_MS, (error) => notifySaveError(error instanceof Error ? error.message : String(error)));

export const onUiSaveError = (listener: SaveErrorListener) => {
  notifySaveError = listener;
};

export const flushUiSavesOnPageHide = () => {
  if (typeof window === 'undefined') return;
  window.addEventListener('pagehide', queue.flush);
};

export const scheduleUiStateSave = (projectId: string, state: UiState) =>
  queue.schedule(`state:${projectId}`, (options) => putUiState(projectId, state, options));

export const scheduleLayoutSave = (projectId: string, layout: LayoutState) =>
  queue.schedule(`layout:${projectId}`, (options) => putLayout(projectId, layout, options));
