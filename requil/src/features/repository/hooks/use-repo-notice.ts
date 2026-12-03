import { useState } from 'react';
import { reportSaveError, useProjectActions, useProjectId, useRepoInfo } from '@entities/project';

type Dismissed = { projectId: string; behind: number };

export const useRepoNotice = () => {
  const info = useRepoInfo();
  const projectId = useProjectId();
  const { pullRepo } = useProjectActions();
  const [dismissed, setDismissed] = useState<Dismissed | null>(null);
  const [isPulling, setIsPulling] = useState(false);
  const behind = info?.upstream ? info.behind : 0;
  const isDismissed = !!dismissed && dismissed.projectId === projectId && dismissed.behind >= behind;

  const handleDismiss = () => {
    if (projectId) setDismissed({ projectId, behind });
  };

  const handlePull = () => {
    if (isPulling) return;
    setIsPulling(true);
    pullRepo()
      .catch(reportSaveError)
      .finally(() => setIsPulling(false));
  };

  return { behind, isVisible: behind > 0 && !isDismissed, isPulling, handleDismiss, handlePull };
};
