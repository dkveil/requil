import { useRef, useState } from 'react';
import { useBundle } from '@entities/project';
import { anchorBelow, type MenuAnchor } from '@shared/components';
import { requestEntityCreate } from '../model/lifecycle-store';

type UseNewEntityMenuParams = { kinds: string[]; viewId: string; stateKey: string };

export const useNewEntityMenu = ({ kinds, viewId, stateKey }: UseNewEntityMenuParams) => {
  const bundle = useBundle();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const options = kinds.flatMap((kind) => {
    const def = bundle?.kinds[kind];
    return def ? [{ kind, name: def.name }] : [];
  });
  const [single] = options.length === 1 ? options : [];

  const create = (kind: string) => {
    setAnchor(null);
    requestEntityCreate({ kind, preset: {}, viewId, openAs: 'select', stateKey });
  };

  const handleTrigger = () => {
    if (single) {
      create(single.kind);
      return;
    }
    if (triggerRef.current) setAnchor(anchor ? null : anchorBelow(triggerRef.current));
  };

  const closeMenu = () => setAnchor(null);

  const returnFocus = () => {
    setAnchor(null);
    triggerRef.current?.focus();
  };

  return { options, single: single ?? null, triggerRef, anchor, create, handleTrigger, closeMenu, returnFocus };
};
