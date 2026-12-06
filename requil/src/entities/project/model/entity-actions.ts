import { createEntityRequest, createTreeStepRequest, deleteEntityRequest, patchEntityRequest } from '../api/project-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet } from './store-api.types';

type EntityActions = Pick<ProjectActions, 'patchEntity' | 'createEntity' | 'deleteEntity' | 'createTreeStep'>;

export const createEntityActions = (get: StoreGet): EntityActions => ({
  patchEntity: async (kind, id, patch) => {
    await patchEntityRequest(requireProjectId(get), kind, id, patch);
    await get().reloadProject();
  },

  createEntity: async (kind, input) => {
    const created = await createEntityRequest(requireProjectId(get), kind, input);
    await get().reloadProject();
    return created.id;
  },

  createTreeStep: async (input) => {
    const created = await createTreeStepRequest(requireProjectId(get), input);
    await get().reloadProject();
    return created;
  },

  deleteEntity: async (kind, id, { force = false } = {}) => {
    await deleteEntityRequest(requireProjectId(get), kind, id, force);
    await get().reloadProject();
  },
});
