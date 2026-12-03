import { createViewRequest, deleteViewRequest, duplicateViewRequest, renameViewRequest, reorderViewsRequest } from '../api/project-api';
import type { ProjectActions } from './project-store.types';
import type { StoreGet } from './store-api.types';

type ViewActions = Pick<ProjectActions, 'createView' | 'renameView' | 'duplicateView' | 'deleteView' | 'moveView'>;

const requireProjectId = (get: StoreGet) => {
  const { projectId } = get();
  if (!projectId) throw new Error('No project is open');
  return projectId;
};

const reloadAndOpen = async (get: StoreGet, viewId: string) => {
  await get().reloadProject();
  get().setActiveView(viewId);
};

export const createViewActions = (get: StoreGet): ViewActions => ({
  createView: async (input) => {
    const { id } = await createViewRequest(requireProjectId(get), input);
    await reloadAndOpen(get, id);
    return id;
  },

  renameView: async (viewId, name) => {
    await renameViewRequest(requireProjectId(get), viewId, name);
    await get().reloadProject();
  },

  duplicateView: async (viewId) => {
    const { id } = await duplicateViewRequest(requireProjectId(get), viewId);
    await reloadAndOpen(get, id);
    return id;
  },

  deleteView: async (viewId) => {
    await deleteViewRequest(requireProjectId(get), viewId);
    await get().reloadProject();
  },

  moveView: async (viewId, offset) => {
    const order = (get().bundle?.views ?? []).map((view) => view.id);
    const from = order.indexOf(viewId);
    const to = from + offset;
    if (from < 0 || to < 0 || to >= order.length) return;
    order.splice(to, 0, ...order.splice(from, 1));
    await reorderViewsRequest(requireProjectId(get), order);
    await get().reloadProject();
  },
});
