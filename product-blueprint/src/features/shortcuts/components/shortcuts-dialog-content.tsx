import { useCallback } from 'react';
import { createPortal } from 'react-dom';
import { SHORTCUT_GROUPS } from '../constants/shortcut-groups';
import { useModalFocus } from '../hooks/use-modal-focus';
import { useShellOverlays } from '../model/shell-overlays';
import { ShortcutKeys } from './shortcut-keys';

export const ShortcutsDialogContent = () => {
  const closeOverlay = useShellOverlays((store) => store.closeOverlay);
  const close = useCallback(() => closeOverlay('shortcuts'), [closeOverlay]);
  const dialogRef = useModalFocus<HTMLDivElement>(close);
  return createPortal(
    <div className="bp-dialog-backdrop bp-shortcuts-backdrop" onPointerDown={(event) => event.target === event.currentTarget && close()}>
      <div ref={dialogRef} className="bp-dialog bp-shortcuts" role="dialog" aria-modal="true" aria-labelledby="bp-shortcuts-title" tabIndex={-1}>
        <header>
          <h2 id="bp-shortcuts-title">Keyboard shortcuts</h2>
          <button type="button" title="Close" aria-label="Close" onClick={close}>
            &times;
          </button>
        </header>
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
      </div>
    </div>,
    document.body,
  );
};
