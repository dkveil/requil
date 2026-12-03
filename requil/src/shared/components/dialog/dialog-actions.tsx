type DialogActionsProps = {
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  isDisabled?: boolean;
  onCancel: () => void;
};

export const DialogActions = ({ submitLabel, pendingLabel, isPending, isDisabled = false, onCancel }: DialogActionsProps) => (
  <footer>
    <button type="button" onClick={onCancel}>
      Cancel
    </button>
    <button type="submit" className="bp-primary" disabled={isPending || isDisabled}>
      {isPending ? pendingLabel : submitLabel}
    </button>
  </footer>
);
