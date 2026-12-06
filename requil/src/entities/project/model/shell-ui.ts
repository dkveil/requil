import type { SwitchState } from '@core/switches';
import { resolveStageParts } from '@core/concepts';
import type { ConceptDef, LayoutState, Position, UiState, ViewDef } from '@core/model';
import type { SavedUiInput, ShellUi } from './project-store.types';

export const GRAPH_VIEW_TYPE = 'graph';

export const EMPTY_SWITCH_STATE: SwitchState = { values: {}, defaultsRev: 0 };

export const EMPTY_SHELL_UI: ShellUi = { activeView: '', panelOpen: false, openGroups: [], conceptsOff: [], conceptStages: {}, currentOnly: false, foldedStages: [], litStages: [], views: {}, panels: {} };

const resolveActiveView = (requested: string | undefined, views: ViewDef[]) => {
  if (requested && views.some((view) => view.id === requested)) return requested;
  return views[0]?.id ?? '';
};

export const knownStageParts = (concepts: ConceptDef[], addresses: readonly string[] | undefined) =>
  resolveStageParts(concepts, addresses ?? []).map((part) => part.address);

export const normalizeShellUi = (saved: Partial<UiState>, views: ViewDef[], concepts: ConceptDef[]): ShellUi => ({
  activeView: resolveActiveView(saved.activeView, views),
  panelOpen: !!saved.panelOpen,
  openGroups: saved.openGroups ?? [],
  conceptsOff: saved.conceptsOff ?? [],
  conceptStages: saved.conceptStages ?? {},
  currentOnly: !!saved.currentOnly,
  foldedStages: knownStageParts(concepts, saved.foldedStages),
  litStages: knownStageParts(concepts, saved.litStages),
  views: saved.views ?? {},
  panels: saved.panels ?? {},
});

export const toUiState = (ui: ShellUi, selection: SwitchState): UiState => ({
  switches: selection.values,
  defaultsRev: selection.defaultsRev,
  ...ui,
});

const spreadPositions = (positions: Record<string, Position>, views: ViewDef[]): LayoutState =>
  Object.fromEntries(views.filter((view) => view.type === GRAPH_VIEW_TYPE).map((view) => [view.id, { positions: { ...positions } }]));

export const resolveSavedLayout = (saved: SavedUiInput, views: ViewDef[]): LayoutState => {
  if (saved.layout) return saved.layout;
  if (saved.positions) return spreadPositions(saved.positions, views);
  return {};
};
