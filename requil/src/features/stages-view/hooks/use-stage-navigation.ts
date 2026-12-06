import { treeViewsOf } from '@core/views';
import { useBundle, useProjectActions, useShellUi } from '@entities/project';
import type { StageDocArea } from '../model/build-stages-doc';

export const useStageNavigation = (conceptId: string) => {
  const bundle = useBundle();
  const { conceptsOff, conceptStages, currentOnly } = useShellUi();
  const { setConceptOn, setConceptStage, setCurrentOnly, setActiveView, setViewState, navigate, revealConcept, openPage } = useProjectActions();
  const firstTree = bundle ? (treeViewsOf(bundle)[0]?.viewId ?? null) : null;

  const showConcept = () => {
    if (currentOnly) setCurrentOnly(false);
    if (conceptsOff.includes(conceptId)) setConceptOn(conceptId, true);
  };

  return {
    hasTree: !!firstTree,
    openArea: (area: StageDocArea) => {
      if (!area.viewId) return;
      showConcept();
      if (conceptStages[conceptId]) setConceptStage(conceptId, null);
      setViewState(area.viewId, { spotlight: area.id });
      navigate({ view: area.viewId, kind: area.kind, id: area.id });
    },
    showMapAfter: (stageId: string) => {
      if (!firstTree) return;
      showConcept();
      setConceptStage(conceptId, stageId);
      setActiveView(firstTree);
    },
    revealStage: (stageId: string | null) => revealConcept(conceptId, stageId),
    openEntity: (kind: string, id: string) => openPage({ kind, id }),
  };
};

export type StageNavigation = ReturnType<typeof useStageNavigation>;
