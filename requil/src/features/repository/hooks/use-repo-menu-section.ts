import { useEffect, useState } from 'react';
import { reportSaveError, useProjectActions, useRepoInfo } from '@entities/project';
import { useRepoDialogs, type RepoDialog } from '../model/repo-dialogs';
import { repoItemStates } from '../model/repo-summary';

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

  return { info, items, isChecking, handleCheck, handlePull, handleCommit: () => handleDialog('commit'), handlePush: () => handleDialog('push') };
};
