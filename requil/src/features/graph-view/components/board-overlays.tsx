import { formatAddress } from '@core/index';
import type { GraphViewConfig } from '@core/views';
import { useBundle, useProjectIndex } from '@entities/project';
import { addressTitle } from '@features/details';
import { requestEntityDelete } from '@features/entity-lifecycle';
import { fieldLabel } from '@features/entity-page';
import { isReadOnlyNode, type useBoardEditing } from '../hooks/use-board-editing';
import { BoardConfirmDialog, EditCardDialog } from './board-dialogs';
import { CardMenu, KindPickerMenu, LinkFieldMenu } from './board-menus';

type BoardOverlaysProps = { config: GraphViewConfig; editing: ReturnType<typeof useBoardEditing> };

export const BoardOverlays = ({ config, editing }: BoardOverlaysProps) => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const { overlay } = editing;
  if (!overlay || !bundle) return null;
  const titleOfAddress = (kind: string, id: string) => (index ? addressTitle(bundle, index, formatAddress(kind, id)) : id);
  if (overlay.type === 'kinds') {
    return <KindPickerMenu bundle={bundle} label={config.labels.pickKind} kinds={editing.kinds} anchor={overlay.anchor} onPick={(kind) => editing.create(kind, overlay.point)} onClose={editing.close} />;
  }
  if (overlay.type === 'fields') {
    return (
      <LinkFieldMenu
        targetName={editing.titleOf(overlay.target)}
        fields={overlay.fields}
        anchor={overlay.anchor}
        onPick={(field) => editing.resolveLink(overlay.source, overlay.target, overlay.anchor, field)}
        onClose={editing.close}
      />
    );
  }
  if (overlay.type === 'card') {
    const { node } = overlay;
    return (
      <CardMenu
        node={node}
        title={editing.titleOf(node)}
        isReadOnly={isReadOnlyNode(node)}
        anchor={overlay.anchor}
        onOpenPage={() => editing.openPage(node)}
        onEdit={() => editing.openEdit(node)}
        onDelete={() => {
          editing.close();
          requestEntityDelete({ kind: node.kind, id: node.id });
        }}
        onClose={editing.close}
      />
    );
  }
  if (overlay.type === 'replace') {
    const field = overlay.write.field.label;
    return (
      <BoardConfirmDialog
        title="Replace the reference?"
        text={`${field} of “${editing.titleOf(overlay.source)}” points to “${titleOfAddress(overlay.target.kind, overlay.current)}”. Replace it with “${editing.titleOf(overlay.target)}”?`}
        submitLabel="Replace"
        onConfirm={() => editing.applyWrite(overlay.source, overlay.write)}
        onClose={editing.close}
      />
    );
  }
  if (overlay.type === 'unlink') {
    const { edge } = overlay;
    return (
      <BoardConfirmDialog
        title="Remove the reference?"
        text={`“${titleOfAddress(edge.kind, edge.id)}” will no longer point to “${titleOfAddress(edge.targetKind, edge.value)}” through ${fieldLabel(edge.field)}. The cards stay.`}
        submitLabel="Remove"
        onConfirm={() => editing.removeRef(edge)}
        onClose={editing.close}
      />
    );
  }
  const { entity } = overlay.node;
  return entity ? <EditCardDialog bundle={bundle} entity={entity} title={editing.titleOf(overlay.node)} optionLabel={titleOfAddress} onClose={editing.close} /> : null;
};
