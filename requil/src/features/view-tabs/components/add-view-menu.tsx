import type { RefObject } from 'react';
import type { StarterViewType } from '@core/model';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import type { ViewTypeOption } from '../model/view-type-options';

type AddViewMenuProps = {
  options: ViewTypeOption[];
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onPick: (type: StarterViewType) => void;
  onPickPack: () => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

const MENU_LABEL = 'Add view';

export const AddViewMenu = ({ options, anchor, triggerRef, onPick, onPickPack, onClose, onReturnFocus }: AddViewMenuProps) => (
  <PopoverMenu label={MENU_LABEL} anchor={anchor} triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
    <h3>{MENU_LABEL}</h3>
    {options.map((option) => (
      <button
        key={option.type}
        type="button"
        role="menuitem"
        data-bp-view-type={option.type}
        aria-disabled={!!option.unavailable}
        onClick={() => (option.unavailable ? null : onPick(option.type))}
      >
        <b>{option.label}</b>
        <small>{option.unavailable ?? option.description}</small>
      </button>
    ))}
    <hr />
    <button type="button" role="menuitem" data-bp-action="add-pack" onClick={onPickPack}>
      <b>Add from a pack…</b>
      <small>Kinds, views and more from a ready-made pack.</small>
    </button>
  </PopoverMenu>
);
