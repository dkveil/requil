import { changeTabGroupRequest, createViewRequest, deleteViewRequest, duplicateViewRequest, reorderViewsRequest, updateViewRequest } from '../api/project-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet } from './store-api.types';

type ViewActions = Pick<ProjectActions, 'createView' | 'renameView' | 'setViewTabGroup' | 'changeTabGroup' | 'duplicateView' | 'deleteView' | 'moveView'>;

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
    await updateViewRequest(requireProjectId(get), viewId, { name });
    await get().reloadProject();
  },

  setViewTabGroup: async (viewId, tabGroup) => {
    await updateViewRequest(requireProjectId(get), viewId, { tabGroup });
    await get().reloadProject();
  },

  changeTabGroup: async (tabGroup, to) => {
    await changeTabGroupRequest(requireProjectId(get), { tabGroup, to });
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
