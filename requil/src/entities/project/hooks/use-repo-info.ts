import type { RepoInfo } from '@core/model';
import { useProjectStore } from '../model/project-store';

export const useRepoInfo = (): RepoInfo | null =>
  useProjectStore((state) => {
    const { repo, projectId } = state;
    if (!repo || repo.projectId !== projectId || !repo.status.isRepo) return null;
    return repo.status;
  });
