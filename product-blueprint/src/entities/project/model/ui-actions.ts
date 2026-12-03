import { clearCanvasMemory } from '@shared/components';
import type { ProjectActions } from './project-store.types';
import { resolveNavigateView, sameDetails } from './resolve-navigate-view';
import { EMPTY_SWITCH_STATE, normalizeShellUi, resolveSavedLayout, toUiState } from './shell-ui';
import type { StoreGet, StoreSet } from './store-api.types';
import { scheduleLayoutSave, scheduleUiStateSave } from './ui-persistence';

type UiActions = Omit<ProjectActions,   | 'loadRegistry'
  | 'openProject'
  | 'createProject'
  | 'reloadProject'
  | 'patchEntity'
  | 'createEntity'
  | 'deleteEntity'
  | 'createView'
  | 'renameView'
  | 'duplicateView'
  | 'deleteView'
  | 'moveView'
>;

export const createUiActions = (set: StoreSet, get: StoreGet): UiActions => {
  let focusSeq = 0;

  const persistUi = () => {
    const { projectId, ui, switchState } = get();
    if (projectId) scheduleUiStateSave(projectId, toUiState(ui, switchState));
  };

  const persistLayout = () => {
    const { projectId, layout } = get();
    if (projectId) scheduleLayoutSave(projectId, layout);
  };

  const setUi: UiActions['setUi'] = (patch) => {
    set({ ui: { ...get().ui, ...patch } });
    persistUi();
  };

  return {
    setUi,

    setSwitch: (id, on) => {
      const { engine, switchState } = get();
      if (!engine) return;
      set({ switchState: engine.set(switchState, id, on) });
      persistUi();
    },

    setActiveView: (viewId) => setUi({ activeView: viewId }),

    setViewState: (viewId, patch) => {
      const { views } = get().ui;
      setUi({ views: { ...views, [viewId]: { ...views[viewId], ...patch } } });
    },

    setPositions: (viewId, positions) => {
      const { layout } = get();
      set({ layout: { ...layout, [viewId]: { positions: { ...layout[viewId]?.positions, ...positions } } } });
      persistLayout();
    },

    replacePositions: (viewId, positions) => {
      set({ layout: { ...get().layout, [viewId]: { positions } } });
      persistLayout();
    },

    setDetails: (target) => set({ details: sameDetails(get().details, target) ? null : target }),

    openDetails: (target) => set({ details: target }),

    setHoveredSwitch: (id) => set({ hoveredSwitch: id }),

    navigate: (target) => {
      const { bundle, engine, switchState, ui } = get();
      if (!bundle) return;
      const view = resolveNavigateView(bundle.views, target, ui.activeView, engine ? { bundle, engine, switchState } : null);
      focusSeq += 1;
      set({ pendingFocus: { view, kind: target.kind, id: target.id, seq: focusSeq } });
      if (view !== ui.activeView) setUi({ activeView: view });
    },

    consumeFocus: (seq) => {
      if (get().pendingFocus?.seq === seq) set({ pendingFocus: null });
    },

    applySavedState: (saved) => {
      const { bundle, engine } = get();
      if (!bundle) return;
      clearCanvasMemory();
      set({
        switchState: engine ? engine.restore({ switches: saved.switches, defaultsRev: saved.defaultsRev }) : EMPTY_SWITCH_STATE,
        ui: normalizeShellUi(saved, bundle.views),
        layout: resolveSavedLayout(saved, bundle.views),
        details: null,
        hoveredSwitch: null,
        pendingFocus: null,
        viewEpoch: get().viewEpoch + 1,
      });
    },
  };
};
