import { NameDialog } from '@shared/components';

type TabGroupDialogProps =
  | { mode: 'new'; viewName: string; onSubmit: (name: string) => Promise<unknown>; onClose: () => void }
  | { mode: 'rename'; group: string; onSubmit: (name: string) => Promise<unknown>; onClose: () => void };

export const TabGroupDialog = (props: TabGroupDialogProps) =>
  props.mode === 'new' ? (
    <NameDialog
      title="New group"
      titleId="bp-new-group-title"
      lead={`“${props.viewName}” moves into the new group. A group is one tab that lists its views.`}
      initialName=""
      submitLabel="Create group"
      pendingLabel="Saving…"
      onSubmit={props.onSubmit}
      onClose={props.onClose}
    />
  ) : (
    <NameDialog
      title="Rename group"
      titleId="bp-rename-group-title"
      initialName={props.group}
      submitLabel="Rename"
      pendingLabel="Saving…"
      onSubmit={props.onSubmit}
      onClose={props.onClose}
    />
  );
