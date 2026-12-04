import { useCallback } from 'react';
import { formatAddress } from '@core/index';
import { findViewForKind, useBundle, useProjectActions, useProjectIndex, useSwitchEngine, useSwitchState } from '@entities/project';
import { addressTitle } from '@features/details';
import { useLifecycleStore, type CreateRequest } from '../model/lifecycle-store';

const DEFAULT_STATE_KEY = 'state';

export const useCreateEntityDialog = (request: CreateRequest) => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const { navigate, openPage } = useProjectActions();
  const close = useLifecycleStore((store) => store.closeCreate);
  const kind = bundle?.kinds[request.kind] ?? null;

  const optionLabel = useCallback((targetKind: string, id: string) => (index ? addressTitle(index.bundle, index, formatAddress(targetKind, id)) : id), [index]);

  const viewFor = (kindId: string) => request.viewId ?? (bundle && engine ? findViewForKind(bundle.views, kindId, { bundle, engine, switchState }) : null);

  const handleCreated = (id: string) => {
    close();
    request.onCreated?.(id);
    const view = request.openAs === 'page' ? null : viewFor(request.kind);
    if (!view) {
      openPage({ kind: request.kind, id });
      return;
    }
    openPage(null);
    navigate({ view, kind: request.kind, id });
  };

  return { bundle, kind, stateKey: request.stateKey ?? DEFAULT_STATE_KEY, optionLabel, close, handleCreated };
};
