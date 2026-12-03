import { Fragment } from 'react';
import { MOD_KEY } from '../constants/shortcut-groups';
import { modKeyLabel } from '../model/mod-key-label';
import '../shortcuts.css';

type ShortcutKeysProps = { keys: string[][] };

export const ShortcutKeys = ({ keys }: ShortcutKeysProps) => (
  <span className="bp-keys">
    {keys.map((chord, chordIndex) => (
      <Fragment key={chordIndex}>
        {chordIndex > 0 && <span className="bp-keys-or">or</span>}
        {chord.map((key) => (
          <kbd key={key}>{key === MOD_KEY ? modKeyLabel() : key}</kbd>
        ))}
      </Fragment>
    ))}
  </span>
);
