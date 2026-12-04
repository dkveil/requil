import { EntityCreateForm } from '@features/entity-editor';
import { Dialog } from '@shared/components';
import { useCreateEntityDialog } from '../hooks/use-create-entity-dialog';
import type { CreateRequest } from '../model/lifecycle-store';

type CreateEntityDialogProps = { request: CreateRequest };

const TITLE_ID = 'bp-create-entity-title';

export const CreateEntityDialog = ({ request }: CreateEntityDialogProps) => {
  const { bundle, kind, stateKey, optionLabel, close, handleCreated } = useCreateEntityDialog(request);
  if (!bundle || !kind) return null;
  return (
    <Dialog title={`New ${kind.name}`} titleId={TITLE_ID} className="bp-create-dialog" onClose={close}>
      {!!kind.description && <p className="bp-dialog-lead">{kind.description}</p>}
      <EntityCreateForm bundle={bundle} kind={kind} stateKey={stateKey} preset={request.preset} optionLabel={optionLabel} onCreated={handleCreated} onCancel={close} />
    </Dialog>
  );
};
