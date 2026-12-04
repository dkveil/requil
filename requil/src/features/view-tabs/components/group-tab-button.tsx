import type { KeyboardEvent, MouseEvent } from 'react';
import type { ViewDef } from '@core/model';
import { Icon } from '@shared/components';

type GroupTabButtonProps = {
  name: string;
  activeView: ViewDef | null;
  isOpen: boolean;
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
  onContextMenu: (event: MouseEvent<HTMLButtonElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
};

const CHEVRON_SIZE_PX = 12;

export const GroupTabButton = ({ name, activeView, isOpen, onToggle, onContextMenu, onKeyDown }: GroupTabButtonProps) => (
  <button
    type="button"
    role="tab"
    className="bp-tab-group"
    data-bp-group={name}
    aria-selected={!!activeView}
    aria-haspopup="menu"
    aria-expanded={isOpen}
    onClick={onToggle}
    onContextMenu={onContextMenu}
    onKeyDown={onKeyDown}
  >
    <Icon name="folder" className="bp-tab-group-icon" />
    <span className="bp-tab-group-label">
      <span className="bp-tab-group-name">{name}</span>
      {activeView && <span className="bp-tab-group-view">: {activeView.name}</span>}
    </span>
    <Icon name="chevron-down" size={CHEVRON_SIZE_PX} className="bp-tab-group-chevron" />
  </button>
);
