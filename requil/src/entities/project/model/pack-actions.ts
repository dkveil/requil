import { fetchPacksRequest, postPackRequest } from '../api/pack-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet } from './store-api.types';

type PackActions = Pick<ProjectActions, 'fetchPacks' | 'planPack' | 'installPack'>;

export const createPackActions = (get: StoreGet): PackActions => ({
  fetchPacks: () => fetchPacksRequest(),

  planPack: async (input) => (await postPackRequest(requireProjectId(get), { ...input, dryRun: true })).plan,

  installPack: async (input) => {
    const response = await postPackRequest(requireProjectId(get), { ...input, dryRun: false });
    await get().reloadProject();
    const [firstView] = response.result?.views ?? [];
    if (firstView) get().setActiveView(firstView);
    return response;
  },
});
