import { createPortal } from 'react-dom';
import { useRepoNotice } from '../hooks/use-repo-notice';
import { countLabel } from '../model/repo-summary';
import '../repository.css';

const DISMISS_LABEL = 'Dismiss';

export const RepoNotice = () => {
  const notice = useRepoNotice();
  if (!notice.isVisible) return null;
  return createPortal(
    <div className="bp-repo-notice" role="status" aria-live="polite">
      <span>The map changed in the repository: {countLabel(notice.behind, 'new commit', 'new commits')}</span>
      <button type="button" data-bp-action="repo-notice-pull" disabled={notice.isPulling} onClick={notice.handlePull}>
        {notice.isPulling ? 'Pulling…' : 'Pull'}
      </button>
      <button type="button" className="bp-repo-notice-dismiss" title={DISMISS_LABEL} aria-label={DISMISS_LABEL} onClick={notice.handleDismiss}>
        &times;
      </button>
    </div>,
    document.body,
  );
};
