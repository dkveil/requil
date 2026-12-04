import type { Bundle } from '@core/model';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import type { GraphNode } from '../model/graph-model.types';
import type { LinkField } from '../model/ref-fields';

type KindPickerMenuProps = { bundle: Bundle; label: string; kinds: string[]; anchor: MenuAnchor; onPick: (kind: string) => void; onClose: () => void };

export const KindPickerMenu = ({ bundle, label, kinds, anchor, onPick, onClose }: KindPickerMenuProps) => (
  <PopoverMenu label={label} anchor={anchor} className="bp-board-menu" onClose={onClose} onReturnFocus={onClose}>
    <h3>{label}</h3>
    {kinds.map((kind) => (
      <button key={kind} type="button" role="menuitem" data-bp-kind={kind} onClick={() => onPick(kind)}>
        {bundle.kinds[kind]?.name ?? kind}
      </button>
    ))}
  </PopoverMenu>
);

type LinkFieldMenuProps = { targetName: string; fields: LinkField[]; anchor: MenuAnchor; onPick: (field: LinkField) => void; onClose: () => void };

const FIELD_MENU_LABEL = 'Link through';

export const LinkFieldMenu = ({ targetName, fields, anchor, onPick, onClose }: LinkFieldMenuProps) => (
  <PopoverMenu label={FIELD_MENU_LABEL} anchor={anchor} className="bp-board-menu" onClose={onClose} onReturnFocus={onClose}>
    <h3>
      {FIELD_MENU_LABEL} to {targetName}
    </h3>
    {fields.map((field) => (
      <button key={field.field} type="button" role="menuitem" data-bp-field={field.field} onClick={() => onPick(field)}>
        <b>{field.label}</b>
        <small>{field.isList ? 'Adds to the list' : 'One value'}</small>
      </button>
    ))}
  </PopoverMenu>
);

type CardMenuProps = {
  node: GraphNode;
  title: string;
  isReadOnly: boolean;
  anchor: MenuAnchor;
  onOpenPage: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
};

const READ_ONLY_TEXT = 'From a feature or another project';

export const CardMenu = ({ node, title, isReadOnly, anchor, onOpenPage, onEdit, onDelete, onClose }: CardMenuProps) => (
  <PopoverMenu label={title} anchor={anchor} className="bp-board-menu" onClose={onClose} onReturnFocus={onClose}>
    <h3>{title}</h3>
    <button type="button" role="menuitem" data-bp-action="open-page" onClick={onOpenPage}>
      Open page
    </button>
    <button type="button" role="menuitem" data-bp-action="edit" aria-disabled={isReadOnly} onClick={isReadOnly ? undefined : onEdit}>
      Edit
      {isReadOnly && <small>{READ_ONLY_TEXT}</small>}
    </button>
    <hr />
    <button type="button" role="menuitem" data-bp-action="delete" className="bp-menu-danger" aria-disabled={isReadOnly} data-kind={node.kind} onClick={isReadOnly ? undefined : onDelete}>
      Delete
    </button>
  </PopoverMenu>
);
