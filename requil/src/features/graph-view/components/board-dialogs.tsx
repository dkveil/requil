import type { FormEvent } from 'react';
import type { Bundle, Entity } from '@core/model';
import { EntityEditor } from '@features/entity-editor';
import { Dialog, DialogActions } from '@shared/components';

type ConfirmDialogProps = { title: string; text: string; submitLabel: string; onConfirm: () => void; onClose: () => void };

const CONFIRM_TITLE_ID = 'bp-board-confirm-title';
const EDIT_TITLE_ID = 'bp-board-edit-title';
const STATE_KEY = 'state';

export const BoardConfirmDialog = ({ title, text, submitLabel, onConfirm, onClose }: ConfirmDialogProps) => {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm();
  };
  return (
    <Dialog title={title} titleId={CONFIRM_TITLE_ID} className="bp-board-confirm" onClose={onClose} onSubmit={handleSubmit}>
      <p className="bp-dialog-lead">{text}</p>
      <DialogActions submitLabel={submitLabel} pendingLabel={submitLabel} isPending={false} onCancel={onClose} />
    </Dialog>
  );
};

type EditCardDialogProps = { bundle: Bundle; entity: Entity; title: string; optionLabel: (kind: string, id: string) => string; onClose: () => void };

export const EditCardDialog = ({ bundle, entity, title, optionLabel, onClose }: EditCardDialogProps) => {
  const kind = bundle.kinds[entity.kind];
  if (!kind) return null;
  return (
    <Dialog title={`Edit ${title}`} titleId={EDIT_TITLE_ID} className="bp-create-dialog bp-board-edit" onClose={onClose}>
      <EntityEditor bundle={bundle} kind={kind} entity={entity} stateKey={STATE_KEY} optionLabel={optionLabel} onClose={onClose} />
    </Dialog>
  );
};
