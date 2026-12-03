import { useCallback } from 'react';

import { type DetailsTarget, useProjectStore } from '@entities/project';

import { isPanelBound } from '../model/details-target';

type ShowDetailsOptions = { toggle?: boolean };

export const showDetails = (target: DetailsTarget, { toggle = false }: ShowDetailsOptions = {}) => {
  const { engine, ui, openDetails, setDetails, setUi } = useProjectStore.getState();
  if (toggle) setDetails(target);
  else openDetails(target);
  if (engine && isPanelBound(engine, target) && !ui.panelOpen) setUi({ panelOpen: true });
};

export const useShowDetails = (): ((target: DetailsTarget, options?: ShowDetailsOptions) => void) =>
  useCallback((target: DetailsTarget, options?: ShowDetailsOptions) => showDetails(target, options), []);
