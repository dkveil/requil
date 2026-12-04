import { useEffect, useState } from 'react';
import { reportSaveError, useProjectActions, useRepoInfo } from '@entities/project';
import { useRepoDialogs, type RepoDialog } from '../model/repo-dialogs';
import { REPO_ACTIONS, repoItemStates, type RepoAction } from '../model/repo-summary';

type UseRepoMenuSectionParams = { onDone: () => void };

export const useRepoMenuSection = ({ onDone }: UseRepoMenuSectionParams) => {
  const info = useRepoInfo();
  const { loadRepoStatus, checkRepo, pullRepo } = useProjectActions();
  const openDialog = useRepoDialogs((store) => store.openDialog);
  const [isChecking, setIsChecking] = useState(false);

  useEffect(() => {
    loadRepoStatus().catch(reportSaveError);
  }, [loadRepoStatus]);

  const items = info ? repoItemStates(info) : null;
  const actions = items ? REPO_ACTIONS.filter((action) => !items[action].isDisabled) : [];

  const handleCheck = () => {
    if (isChecking || items?.check.isDisabled) return;
    setIsChecking(true);
    checkRepo()
      .catch(reportSaveError)
      .finally(() => setIsChecking(false));
  };

  const handlePull = () => {
    if (items?.pull.isDisabled) return;
    onDone();
    pullRepo().catch(reportSaveError);
  };

  const handleDialog = (dialog: RepoDialog) => {
    if (items?.[dialog].isDisabled) return;
    onDone();
    openDialog(dialog);
  };

  const handlers: Record<RepoAction, () => void> = {
    check: handleCheck,
    pull: handlePull,
    commit: () => handleDialog('commit'),
    push: () => handleDialog('push'),
  };

  return { info, items, actions, isChecking, handlers };
};
