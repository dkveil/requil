import { Icon, type IconName } from '@shared/components';
import type { RepoAction, RepoItemState } from '../model/repo-summary';

type RepoMenuItemProps = { action: RepoAction; state: RepoItemState; isBusy?: boolean; onClick: () => void };

const ACTION_ICONS: Record<RepoAction, IconName> = { check: 'refresh', pull: 'arrow-down', commit: 'commit', push: 'arrow-up' };

const ACTION_LABELS: Record<RepoAction, string> = { check: 'Check for changes', pull: 'Pull', commit: 'Commit', push: 'Push' };

export const RepoMenuItem = ({ action, state, isBusy = false, onClick }: RepoMenuItemProps) => {
  const label = isBusy ? 'Checking…' : `${ACTION_LABELS[action]}: ${state.hint}`;
  return (
    <button
      type="button"
      role="menuitem"
      className="bp-repo-action"
      data-bp-action={`repo-${action}`}
      aria-label={label}
      title={label}
      aria-busy={isBusy}
      aria-disabled={state.isDisabled || isBusy}
      onClick={onClick}
    >
      <Icon name={ACTION_ICONS[action]} />
    </button>
  );
};
