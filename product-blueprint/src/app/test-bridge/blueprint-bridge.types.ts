import type { Bundle, LayoutState, UiState } from '@core/model';
import type { SavedUiInput } from '@entities/project';
import type { CanvasView } from '@shared/components';

export type BridgeState = UiState & { layout: LayoutState };

export type BlueprintBridge = {
  ready: boolean;
  readonly projectId: string | null;
  readonly state: BridgeState;
  readonly bundle: Bundle | null;
  readonly view: CanvasView | null;
  applyState: (partial: SavedUiInput) => Promise<void>;
  openProject: (projectId: string) => Promise<void>;
};

declare global {
  interface Window {
    blueprint?: BlueprintBridge;
  }
}
