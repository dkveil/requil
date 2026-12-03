import { useShallow } from 'zustand/react/shallow';
import { useProjectStore } from '../model/project-store';
import type { ProjectActions } from '../model/project-store.types';

export const useProjectActions = (): ProjectActions =>
  useProjectStore(
    useShallow((state) => ({
      loadRegistry: state.loadRegistry,
      openProject: state.openProject,
      createProject: state.createProject,
      reloadProject: state.reloadProject,
      setSwitch: state.setSwitch,
      setConceptOn: state.setConceptOn,
      setActiveView: state.setActiveView,
      setUi: state.setUi,
      setViewState: state.setViewState,
      setPositions: state.setPositions,
      replacePositions: state.replacePositions,
      patchEntity: state.patchEntity,
      createEntity: state.createEntity,
      deleteEntity: state.deleteEntity,
      createView: state.createView,
      renameView: state.renameView,
      duplicateView: state.duplicateView,
      deleteView: state.deleteView,
      moveView: state.moveView,
      createConcept: state.createConcept,
      updateConcept: state.updateConcept,
      deleteConcept: state.deleteConcept,
      fetchConceptBrief: state.fetchConceptBrief,
      setDetails: state.setDetails,
      openDetails: state.openDetails,
      setHoveredSwitch: state.setHoveredSwitch,
      navigate: state.navigate,
      consumeFocus: state.consumeFocus,
      applySavedState: state.applySavedState,
    })),
  );
