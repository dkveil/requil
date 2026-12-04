import { useMemo } from 'react';

import { useBundle, useDetails, useProjectActions, useProjectIndex, useShellUi, useSwitchEngine, useSwitchState } from '@entities/project';

import { readDetailsConfig } from '@core/views';
import { buildDetails } from '../model/build-details';
import type { DetailsGo, DetailsModel } from '../model/details-model.types';
import { decodeDetailsKey, isPanelBound } from '../model/details-target';
import { showDetails } from './use-show-details';

type UseDetailsPanelResult = {
  model: DetailsModel | null;
  isVisible: boolean;
  brokenLinkTitle: string;
  handleClose: () => void;
  handleShowDetails: (key: string) => void;
  handleGo: (go: DetailsGo) => void;
  handleOpenEntity: (kind: string, id: string) => void;
  handleOpenPage: (() => void) | null;
  entityTarget: { kind: string; id: string } | null;
};

export const useDetailsPanel = (): UseDetailsPanelResult => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const details = useDetails();
  const index = useProjectIndex();
  const { panelOpen } = useShellUi();
  const { openDetails, navigate, openPage } = useProjectActions();
  const config = useMemo(() => (bundle ? readDetailsConfig(bundle) : null), [bundle]);

  const model = useMemo(() => {
    if (!bundle || !engine || !config) return null;
    return buildDetails({ bundle, engine, switchState, config, index }, details);
  }, [bundle, engine, switchState, config, index, details]);

  const isVisible = !!model && !!engine && (!isPanelBound(engine, details) || panelOpen);
  const pageTarget = details && 'kind' in details && bundle?.kinds[details.kind] ? details : null;

  return {
    model,
    isVisible,
    brokenLinkTitle: config?.relations.broken ?? '',
    handleClose: () => openDetails(null),
    handleShowDetails: (key) => {
      if (bundle && engine) showDetails(decodeDetailsKey(bundle, engine, key));
    },
    handleGo: ({ view, kind, id }) => navigate({ view, kind, id }),
    handleOpenEntity: (kind, id) => showDetails({ kind, id }),
    handleOpenPage: pageTarget ? () => openPage({ kind: pageTarget.kind, id: pageTarget.id }) : null,
    entityTarget: pageTarget ? { kind: pageTarget.kind, id: pageTarget.id } : null,
  };
};
