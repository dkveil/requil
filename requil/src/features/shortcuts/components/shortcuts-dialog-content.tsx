import { useCallback } from 'react';
import { Dialog } from '@shared/components';
import { SHORTCUT_GROUPS } from '../constants/shortcut-groups';
import { useShellOverlays } from '../model/shell-overlays';
import { ShortcutKeys } from './shortcut-keys';

export const ShortcutsDialogContent = () => {
  const closeOverlay = useShellOverlays((store) => store.closeOverlay);
  const close = useCallback(() => closeOverlay('shortcuts'), [closeOverlay]);
  return (
    <Dialog title="Keyboard shortcuts" titleId="bp-shortcuts-title" className="bp-shortcuts" backdropClassName="bp-shortcuts-backdrop" onClose={close}>
      <div className="bp-shortcuts-groups">
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title}>
            <h3>{group.title}</h3>
            <dl>
              {group.entries.map((entry) => (
                <div key={entry.label}>
                  <dt>{entry.label}</dt>
                  <dd>
                    <ShortcutKeys keys={entry.keys} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
};
