import { useMemo } from 'react';
import { builtStateOf } from '@core/concepts';
import { projectPlanCounts, type MapPanelLabels, type SwitchesPanelConfig } from '@core/views';
import { useBundle, useDetails, useProjectActions, useSelection, useShellUi, useSwitchEngine } from '@entities/project';
import { buildSwitchesView, useSwitchesPanel, type SwitchesPanelHandlers, type SwitchesView } from '@features/switches';
import { buildConceptsView, type ConceptsView } from '../model/build-concepts-view';
import { conceptColorCss } from '../model/concept-color-css';
import { conceptKey, groupKey } from '../model/concept-keys';
import { resolveConceptColors } from '../model/concept-palette';

export type ConceptsPanelModel = {
  view: ConceptsView;
  summary: SwitchesView;
  texts: SwitchesPanelConfig;
  labels: MapPanelLabels;
  colorCss: string;
  isOpen: boolean;
  handlers: SwitchesPanelHandlers;
  scopedHandlers: (scope: string) => SwitchesPanelHandlers;
  handleSetExpanded: (conceptId: string, isExpanded: boolean) => void;
  handleSetConceptOn: (conceptId: string, isOn: boolean) => void;
  handleShowStage: (conceptId: string, stageId: string) => void;
  handleToggleBaseline: () => void;
  handleSetStageFolded: (address: string, isFolded: boolean) => void;
};

export const useConceptsPanel = (): ConceptsPanelModel | null => {
  const panel = useSwitchesPanel();
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const selection = useSelection();
  const details = useDetails();
  const { openGroups, conceptsOff, conceptStages, currentOnly, foldedStages, litStages } = useShellUi();
  const { setConceptOn, setConceptStage, setCurrentOnly, setStageFolded } = useProjectActions();
  const texts = panel?.texts ?? null;
  const concepts = bundle?.concepts;

  const colors = useMemo(() => resolveConceptColors(concepts ?? []), [concepts]);
  const planCounts = useMemo(() => (bundle ? projectPlanCounts(bundle) : []), [bundle]);
  const built = useMemo(() => (bundle ? builtStateOf(bundle) : { tracks: false, built: 0 }), [bundle]);
  const colorCss = useMemo(() => conceptColorCss(concepts ?? [], colors), [concepts, colors]);
  const view = useMemo(() => {
    if (!bundle || !engine || !texts) return null;
    const { groups } = buildSwitchesView({ bundle, engine, switchState: selection, details, openGroups, texts });
    return buildConceptsView({
      concepts: bundle.concepts,
      colors,
      engine,
      selection,
      groups,
      openGroups,
      conceptsOff,
      conceptStages,
      planCounts,
      built,
      currentOnly,
      foldedStages,
      litStages,
      labels: texts.map,
    });
  }, [bundle, engine, texts, selection, details, openGroups, conceptsOff, conceptStages, colors, planCounts, built, currentOnly, foldedStages, litStages]);

  if (!panel || !view) return null;
  const { handlers } = panel;

  return {
    view,
    summary: panel.view,
    texts: panel.texts,
    labels: panel.texts.map,
    colorCss,
    isOpen: panel.isOpen,
    handlers,
    scopedHandlers: (scope) => ({
      ...handlers,
      handleGroupToggle: (group, isOpen) => handlers.handleGroupToggle(groupKey(scope, group), isOpen),
    }),
    handleSetExpanded: (conceptId, isExpanded) => handlers.handleGroupToggle(conceptKey(conceptId), isExpanded),
    handleSetConceptOn: setConceptOn,
    handleShowStage: (conceptId, stageId) => setConceptStage(conceptId, stageId || null),
    handleToggleBaseline: () => setCurrentOnly(!view.isBaselineOnly),
    handleSetStageFolded: setStageFolded,
  };
};
