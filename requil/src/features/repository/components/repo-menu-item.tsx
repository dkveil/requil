import type { RepoItemState } from '../model/repo-summary';

type RepoMenuItemProps = { action: string; label: string; state: RepoItemState; onClick: () => void };

export const RepoMenuItem = ({ action, label, state, onClick }: RepoMenuItemProps) => (
  <button type="button" role="menuitem" data-bp-action={action} aria-disabled={state.isDisabled} onClick={onClick}>
    {label}
    <small>{state.hint}</small>
  </button>
);
