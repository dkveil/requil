import { createAreaConceptRequest, createConceptRequest, deleteConceptRequest, fetchConceptBriefRequest, patchConceptRequest, planAreaRequest } from '../api/project-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet } from './store-api.types';

type ConceptActions = Pick<ProjectActions, 'createConcept' | 'createAreaConcept' | 'planArea' | 'updateConcept' | 'deleteConcept' | 'fetchConceptBrief'>;

export const createConceptActions = (get: StoreGet): ConceptActions => ({
  createConcept: async (input) => {
    const { id } = await createConceptRequest(requireProjectId(get), input);
    await get().reloadProject();
    return id;
  },

  createAreaConcept: async (input) => {
    const created = await createAreaConceptRequest(requireProjectId(get), input);
    await get().reloadProject();
    return created;
  },

  planArea: async (input) => {
    const planned = await planAreaRequest(requireProjectId(get), input);
    await get().reloadProject();
    return planned;
  },

  updateConcept: async (conceptId, patch) => {
    await patchConceptRequest(requireProjectId(get), conceptId, patch);
    await get().reloadProject();
  },

  deleteConcept: async (conceptId) => {
    await deleteConceptRequest(requireProjectId(get), conceptId);
    await get().reloadProject();
  },

  fetchConceptBrief: async (conceptId, features, stageId) => {
    const { text } = await fetchConceptBriefRequest(requireProjectId(get), conceptId, features, stageId);
    return text;
  },
});
