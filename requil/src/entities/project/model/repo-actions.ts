import type { RepoStatus } from '@core/model';
import {
  checkRepoRequest,
  commitRepoRequest,
  createFromRepositoryRequest,
  fetchRepoStatusRequest,
  pullRepoRequest,
  pushRepoRequest,
} from '../api/repo-api';
import type { ProjectActions } from './project-store.types';
import { requireProjectId } from './require-project-id';
import type { StoreGet, StoreSet } from './store-api.types';

type RepoActions = Pick<ProjectActions, 'loadRepoStatus' | 'checkRepo' | 'commitRepo' | 'pullRepo' | 'pushRepo' | 'createFromRepository'>;

export const createRepoActions = (set: StoreSet, get: StoreGet): RepoActions => {
  const remember = (projectId: string, status: RepoStatus) => {
    if (get().projectId === projectId) set({ repo: { projectId, status } });
    return status;
  };

  const refresh = async (request: (projectId: string) => Promise<RepoStatus>) => {
    const { projectId } = get();
    if (!projectId) return null;
    return remember(projectId, await request(projectId));
  };

  return {
    loadRepoStatus: () => refresh(fetchRepoStatusRequest),

    checkRepo: () => refresh(checkRepoRequest),

    commitRepo: async (message) => {
      const projectId = requireProjectId(get);
      remember(projectId, await commitRepoRequest(projectId, message));
    },

    pullRepo: async () => {
      const projectId = requireProjectId(get);
      remember(projectId, await pullRepoRequest(projectId));
      await Promise.all([get().loadRegistry(), get().reloadProject()]);
    },

    pushRepo: async () => {
      const projectId = requireProjectId(get);
      remember(projectId, await pushRepoRequest(projectId));
    },

    createFromRepository: async (url) => {
      const created = await createFromRepositoryRequest(url);
      await get().loadRegistry();
      return created;
    },
  };
};
