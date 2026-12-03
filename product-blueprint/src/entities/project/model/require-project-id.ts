import type { StoreGet } from './store-api.types';

export const requireProjectId = (get: StoreGet) => {
  const { projectId } = get();
  if (!projectId) throw new Error('No project is open');
  return projectId;
};
