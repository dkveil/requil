import { useMemo, useState } from 'react';

import { formatAddress } from '@core/index';
import { addressTitle, decodeDetailsKey, isConceptKind, revealConceptTarget, type DetailsActions } from '@features/details';
import { findViewForKind, type PageTarget, useBundle, useProjectActions, useProjectIndex, useSwitchEngine, useSwitchState } from '@entities/project';

import { buildPageModel } from '../model/page-model';

const STATE_KEY = 'state';
const EVIDENCE_KEY = 'evidence';

export const useEntityPage = (page: PageTarget) => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const { openPage, navigate } = useProjectActions();
  const [isEditing, setIsEditing] = useState(false);

  const model = useMemo(
    () => (index ? buildPageModel({ index, kind: page.kind, id: page.id, stateKey: STATE_KEY, evidenceKey: EVIDENCE_KEY }) : null),
    [index, page.kind, page.id],
  );
  const viewId = useMemo(
    () => (bundle && engine ? findViewForKind(bundle.views, page.kind, { bundle, engine, switchState }) : null),
    [bundle, engine, switchState, page.kind],
  );
  const viewName = bundle?.views.find((view) => view.id === viewId)?.name ?? '';

  const close = () => openPage(null);

  const openTarget = (kind: string, id: string) => {
    if (isConceptKind(kind)) {
      close();
      revealConceptTarget(kind, id);
      return;
    }
    if (bundle?.kinds[kind]) openPage({ kind, id });
  };

  const showInView = () => {
    close();
    navigate({ view: viewId ?? undefined, kind: page.kind, id: page.id });
  };

  const actions: DetailsActions = {
    onShowDetails: (key) => {
      const target = bundle && engine ? decodeDetailsKey(bundle, engine, key) : null;
      if (target && 'kind' in target) openTarget(target.kind, target.id);
    },
    onGo: ({ view, kind, id }) => {
      close();
      navigate({ view, kind, id });
    },
    onOpenEntity: openTarget,
    brokenLinkTitle: '',
  };

  const optionLabel = (kind: string, id: string) => (index ? addressTitle(index.bundle, index, formatAddress(kind, id)) : id);

  const isEditable = !!model?.entity && !!model.kindDef && !model.entity.origin;

  return {
    bundle,
    model,
    projectName: bundle?.project.name ?? '',
    viewName,
    canShowInView: !!viewId,
    isEditable,
    isEditing,
    setIsEditing,
    close,
    openTarget,
    showInView,
    actions,
    optionLabel,
  };
};
