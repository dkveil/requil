import { useRepoMonitor } from '../hooks/use-repo-monitor';
import { useRepoDialogs } from '../model/repo-dialogs';
import { RepoCommitDialog } from './repo-commit-dialog';
import { RepoNotice } from './repo-notice';
import { RepoPushDialog } from './repo-push-dialog';

export const RepoOverlays = () => {
  useRepoMonitor();
  const dialog = useRepoDialogs((store) => store.dialog);
  const closeDialog = useRepoDialogs((store) => store.closeDialog);
  return (
    <>
      <RepoNotice />
      {dialog === 'commit' && <RepoCommitDialog onClose={closeDialog} />}
      {dialog === 'push' && <RepoPushDialog onClose={closeDialog} />}
    </>
  );
};
