import { createEntityRequest, deleteEntityRequest, patchEntityRequest } from '../api/project-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet } from './store-api.types';

type EntityActions = Pick<ProjectActions, 'patchEntity' | 'createEntity' | 'deleteEntity'>;

export const createEntityActions = (get: StoreGet): EntityActions => ({
  patchEntity: async (kind, id, patch) => {
    await patchEntityRequest(requireProjectId(get), kind, id, patch);
    await get().reloadProject();
  },

  createEntity: async (kind, id, data) => {
    await createEntityRequest(requireProjectId(get), kind, id, data);
    await get().reloadProject();
  },

  deleteEntity: async (kind, id) => {
    await deleteEntityRequest(requireProjectId(get), kind, id);
    await get().reloadProject();
  },
});
