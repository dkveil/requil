import { maskSwitchState } from '@core/concepts';
import type { SwitchState } from '@core/switches';
import { clearCanvasMemory } from '@shared/components';
import type { ProjectActions, ShellUi } from './project-store.types';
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
  | 'createTreeStep'
  | 'createView'
  | 'renameView'
  | 'setViewTabGroup'
  | 'changeTabGroup'
  | 'duplicateView'
  | 'deleteView'
  | 'moveView'
  | 'createConcept'
  | 'createAreaConcept'
  | 'planArea'
  | 'updateConcept'
  | 'deleteConcept'
  | 'fetchConceptBrief'
  | 'loadRepoStatus'
  | 'checkRepo'
  | 'commitRepo'
  | 'pullRepo'
  | 'pushRepo'
  | 'createFromRepository'
  | 'fetchPacks'
  | 'planPack'
  | 'installPack'
>;

export const createUiActions = (set: StoreSet, get: StoreGet): UiActions => {
  let focusSeq = 0;

  const persistUi = () => {
    const { projectId, ui, selection } = get();
    if (projectId) scheduleUiStateSave(projectId, toUiState(ui, selection));
  };

  const persistLayout = () => {
    const { projectId, layout } = get();
    if (projectId) scheduleLayoutSave(projectId, layout);
  };

  const setUi: UiActions['setUi'] = (patch) => {
    set({ ui: { ...get().ui, ...patch } });
    persistUi();
  };

  const shownState = (selection: SwitchState, { conceptsOff, conceptStages }: Pick<ShellUi, 'conceptsOff' | 'conceptStages'>) => {
    const { engine, bundle } = get();
    return engine && bundle ? maskSwitchState(engine, selection, bundle.concepts, conceptsOff, conceptStages) : selection;
  };

  return {
    setUi,

    setSwitch: (id, on) => {
      const { engine, selection, ui } = get();
      if (!engine) return;
      const next = engine.set(selection, id, on);
      set({ selection: next, switchState: shownState(next, ui) });
      persistUi();
    },

    setConceptOn: (conceptId, on) => {
      const { selection, ui } = get();
      const conceptsOff = on ? ui.conceptsOff.filter((id) => id !== conceptId) : [...new Set([...ui.conceptsOff, conceptId])];
      const currentOnly = ui.currentOnly && !on;
      set({ ui: { ...ui, conceptsOff, currentOnly }, switchState: shownState(selection, { ...ui, conceptsOff }) });
      persistUi();
    },

    setConceptStage: (conceptId, stageId) => {
      const { selection, ui } = get();
      const others = Object.fromEntries(Object.entries(ui.conceptStages).filter(([id]) => id !== conceptId));
      const conceptStages = stageId ? { ...others, [conceptId]: stageId } : others;
      set({ ui: { ...ui, conceptStages }, switchState: shownState(selection, { ...ui, conceptStages }) });
      persistUi();
    },

    setCurrentOnly: (isOn) => {
      const { selection, ui, bundle } = get();
      const conceptsOff = isOn ? (bundle?.concepts ?? []).map((concept) => concept.id) : [];
      set({ ui: { ...ui, conceptsOff, currentOnly: isOn }, switchState: shownState(selection, { ...ui, conceptsOff }) });
      persistUi();
    },

    setStageFolded: (address, isFolded) => {
      const { foldedStages } = get().ui;
      if (foldedStages.includes(address) === isFolded) return;
      setUi({ foldedStages: isFolded ? [...foldedStages, address] : foldedStages.filter((item) => item !== address) });
    },

    toggleLitStage: (address) => {
      const { litStages } = get().ui;
      setUi({ litStages: litStages.includes(address) ? litStages.filter((item) => item !== address) : [...litStages, address] });
    },

    setLitStages: (addresses) => setUi({ litStages: [...new Set(addresses)] }),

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

    openPage: (target) => set({ page: target }),

    revealConcept: (conceptId, stageId) => {
      focusSeq += 1;
      set({ conceptReveal: { conceptId, stageId, seq: focusSeq } });
      if (!get().ui.panelOpen) setUi({ panelOpen: true });
    },

    consumeConceptReveal: (seq) => {
      if (get().conceptReveal?.seq === seq) set({ conceptReveal: null });
    },

    consumeFocus: (seq) => {
      if (get().pendingFocus?.seq === seq) set({ pendingFocus: null });
    },

    applySavedState: (saved) => {
      const { bundle, engine } = get();
      if (!bundle) return;
      clearCanvasMemory();
      const selection = engine ? engine.restore({ switches: saved.switches, defaultsRev: saved.defaultsRev }) : EMPTY_SWITCH_STATE;
      const ui = normalizeShellUi(saved, bundle.views, bundle.concepts);
      set({
        selection,
        switchState: shownState(selection, ui),
        ui,
        layout: resolveSavedLayout(saved, bundle.views),
        details: null,
        hoveredSwitch: null,
        pendingFocus: null,
        viewEpoch: get().viewEpoch + 1,
      });
    },
  };
};
