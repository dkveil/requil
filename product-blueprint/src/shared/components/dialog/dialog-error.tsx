type DialogErrorProps = { message: string | null };

export const DialogError = ({ message }: DialogErrorProps) =>
  message ? (
    <p className="bp-dialog-error" role="alert">
      {message}
    </p>
  ) : null;
