import { useCallback } from 'react';

import { type DetailsTarget, useProjectStore } from '@entities/project';

import { isPanelBound, switchKindOf } from '../model/details-target';
import { isConceptKind, revealConceptTarget, type OpenTarget } from '../model/link-targets';

type ShowDetailsOptions = { toggle?: boolean };

export const showDetails = (target: DetailsTarget, { toggle = false }: ShowDetailsOptions = {}) => {
  if (target && 'kind' in target && isConceptKind(target.kind)) {
    revealConceptTarget(target.kind, target.id);
    return;
  }
  const { engine, ui, openDetails, setDetails, setUi } = useProjectStore.getState();
  if (toggle) setDetails(target);
  else openDetails(target);
  if (engine && isPanelBound(engine, target) && !ui.panelOpen) setUi({ panelOpen: true });
};

export const openWikiTarget = (kind: string, id: string, fallback: OpenTarget) => {
  const { engine } = useProjectStore.getState();
  if (isConceptKind(kind) || (engine && kind === switchKindOf(engine))) {
    showDetails({ kind, id });
    return;
  }
  fallback(kind, id);
};

export const useShowDetails = (): ((target: DetailsTarget, options?: ShowDetailsOptions) => void) =>
  useCallback((target: DetailsTarget, options?: ShowDetailsOptions) => showDetails(target, options), []);
