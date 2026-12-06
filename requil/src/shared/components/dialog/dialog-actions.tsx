import type { ReactNode } from 'react';

const CANCEL_LABEL = 'Cancel';

type DialogActionsProps = {
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  isDisabled?: boolean;
  aside?: ReactNode;
  cancelLabel?: string;
  onCancel: () => void;
};

export const DialogActions = ({ submitLabel, pendingLabel, isPending, isDisabled = false, aside, cancelLabel = CANCEL_LABEL, onCancel }: DialogActionsProps) => (
  <footer>
    {aside}
    <button type="button" onClick={onCancel}>
      {cancelLabel}
    </button>
    <button type="submit" className="bp-primary" disabled={isPending || isDisabled}>
      {isPending ? pendingLabel : submitLabel}
    </button>
  </footer>
);
