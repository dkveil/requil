type BoardNoticeProps = { message: string; onDismiss: () => void };

export const BoardNotice = ({ message, onDismiss }: BoardNoticeProps) => (
  <p className="bp-board-notice" role="alert">
    <span>{message}</span>
    <button type="button" aria-label="Dismiss" onClick={onDismiss}>
      ×
    </button>
  </p>
);
