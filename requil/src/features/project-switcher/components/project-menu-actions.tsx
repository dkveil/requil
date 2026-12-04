import { ShortcutKeys, MOD_KEY } from '@features/shortcuts';
import { Icon } from '@shared/components';

type ProjectMenuActionsProps = { findingsCount: number; onSearch: () => void; onShowFindings: () => void; onShortcuts: () => void };

export const ProjectMenuActions = ({ findingsCount, onSearch, onShowFindings, onShortcuts }: ProjectMenuActionsProps) => (
  <>
    <button type="button" role="menuitem" className="bp-project-menu-item" data-bp-action="search" onClick={onSearch}>
      <Icon name="search" />
      <span>Search…</span>
      <ShortcutKeys keys={[[MOD_KEY, 'K']]} />
    </button>
    <button type="button" role="menuitem" className="bp-project-menu-item" data-bp-action="findings" onClick={onShowFindings}>
      <Icon name="alert" />
      <span>Findings</span>
      <span className="bp-project-menu-count">{findingsCount}</span>
    </button>
    <button type="button" role="menuitem" className="bp-project-menu-item" data-bp-action="shortcuts" onClick={onShortcuts}>
      <Icon name="keyboard" />
      <span>Keyboard shortcuts</span>
      <ShortcutKeys keys={[['?']]} />
    </button>
  </>
);
