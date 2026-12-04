import type { KeyboardEvent, MouseEvent, RefObject } from 'react';
import type { ViewDef } from '@core/model';
import { PopoverMenu, type MenuAnchor } from '@shared/components';
import { viewTypeLabel } from '../model/view-type-options';

type GroupMenuProps = {
  name: string;
  views: ViewDef[];
  activeViewId: string;
  anchor: MenuAnchor;
  triggerRef: RefObject<HTMLElement | null>;
  onPick: (viewId: string) => void;
  onContextMenu: (viewId: string, event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (viewId: string, event: KeyboardEvent<HTMLButtonElement>) => void;
  onClose: () => void;
  onReturnFocus: () => void;
};

export const GroupMenu = ({ name, views, activeViewId, anchor, triggerRef, onPick, onContextMenu, onKeyDown, onClose, onReturnFocus }: GroupMenuProps) => (
  <PopoverMenu label={`Group ${name}`} anchor={anchor} className="bp-tab-group-menu" triggerRef={triggerRef} onClose={onClose} onReturnFocus={onReturnFocus}>
    {views.map((view) => (
      <button
        key={view.id}
        type="button"
        role="menuitemradio"
        aria-checked={view.id === activeViewId}
        data-bp-view={view.id}
        data-bp-initial={view.id === activeViewId ? '' : undefined}
        onClick={() => onPick(view.id)}
        onContextMenu={(event) => onContextMenu(view.id, event)}
        onKeyDown={(event) => onKeyDown(view.id, event)}
      >
        <span>{view.name}</span>
        <small>{viewTypeLabel(view.type)}</small>
      </button>
    ))}
  </PopoverMenu>
);
