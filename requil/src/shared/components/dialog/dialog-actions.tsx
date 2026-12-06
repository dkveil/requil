import type { ReactNode } from 'react';

type DialogActionsProps = {
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  isDisabled?: boolean;
  aside?: ReactNode;
  onCancel: () => void;
};

export const DialogActions = ({ submitLabel, pendingLabel, isPending, isDisabled = false, aside, onCancel }: DialogActionsProps) => (
  <footer>
    {aside}
    <button type="button" onClick={onCancel}>
      Cancel
    </button>
    <button type="submit" className="bp-primary" disabled={isPending || isDisabled}>
      {isPending ? pendingLabel : submitLabel}
    </button>
  </footer>
);
