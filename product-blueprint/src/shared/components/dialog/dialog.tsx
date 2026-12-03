import type { FormEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@shared/lib/cn';
import { useModalFocus } from '@shared/lib/overlay';

type DialogProps = {
  title: ReactNode;
  titleId: string;
  onClose: () => void;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void;
  className?: string;
  backdropClassName?: string;
  children: ReactNode;
};

const CLOSE_LABEL = 'Close';

export const Dialog = ({ title, titleId, onClose, onSubmit, className, backdropClassName, children }: DialogProps) => {
  const dialogRef = useModalFocus<HTMLDivElement>(onClose);
  return createPortal(
    <div className={cn('bp-dialog-backdrop', backdropClassName ?? null)} onPointerDown={(event) => event.target === event.currentTarget && onClose()}>
      <div ref={dialogRef} className={cn('bp-dialog', className ?? null)} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
        <header>
          <h2 id={titleId}>{title}</h2>
          <button type="button" title={CLOSE_LABEL} aria-label={CLOSE_LABEL} onClick={onClose}>
            &times;
          </button>
        </header>
        {onSubmit ? (
          <form className="bp-dialog-form" onSubmit={onSubmit}>
            {children}
          </form>
        ) : (
          children
        )}
      </div>
    </div>,
    document.body,
  );
};
