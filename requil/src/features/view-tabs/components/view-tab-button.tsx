import type { KeyboardEvent, MouseEvent } from 'react';
import type { ViewDef } from '@core/model';

type ViewTabButtonProps = {
  view: ViewDef;
  isActive: boolean;
  onPick: () => void;
  onContextMenu: (event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

export const ViewTabButton = ({ view, isActive, onPick, onContextMenu, onKeyDown }: ViewTabButtonProps) => (
  <button role="tab" data-tab={view.id} aria-selected={isActive} onClick={onPick} onContextMenu={onContextMenu} onKeyDown={onKeyDown}>
    {view.name}
  </button>
);
