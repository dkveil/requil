import type { ViewDef } from '@core/model';
import { useProjectActions } from '@entities/project';
import { NameDialog } from '@shared/components';

type RenameViewDialogProps = { view: ViewDef; onClose: () => void };

export const RenameViewDialog = ({ view, onClose }: RenameViewDialogProps) => {
  const { renameView } = useProjectActions();
  return (
    <NameDialog
      title="Rename view"
      titleId="bp-rename-view-title"
      initialName={view.name}
      submitLabel="Rename"
      pendingLabel="Saving…"
      onSubmit={(name) => renameView(view.id, name)}
      onClose={onClose}
    />
  );
};
