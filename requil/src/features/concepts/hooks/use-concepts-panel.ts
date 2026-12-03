import { useMemo } from 'react';
import type { SwitchesPanelConfig } from '@core/views';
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
  colorCss: string;
  isOpen: boolean;
  handlers: SwitchesPanelHandlers;
  scopedHandlers: (scope: string) => SwitchesPanelHandlers;
  handleSetExpanded: (conceptId: string, isExpanded: boolean) => void;
  handleSetConceptOn: (conceptId: string, isOn: boolean) => void;
  handleShowStage: (conceptId: string, stageId: string) => void;
  handleToggleBaseline: () => void;
};

export const useConceptsPanel = (): ConceptsPanelModel | null => {
  const panel = useSwitchesPanel();
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const selection = useSelection();
  const details = useDetails();
  const { openGroups, conceptsOff, conceptStages } = useShellUi();
  const { setConceptOn, setConceptStage } = useProjectActions();
  const texts = panel?.texts ?? null;
  const concepts = bundle?.concepts;

  const colors = useMemo(() => resolveConceptColors(concepts ?? []), [concepts]);
  const colorCss = useMemo(() => conceptColorCss(concepts ?? [], colors), [concepts, colors]);
  const view = useMemo(() => {
    if (!bundle || !engine || !texts) return null;
    const { groups } = buildSwitchesView({ bundle, engine, switchState: selection, details, openGroups, texts });
    return buildConceptsView({ concepts: bundle.concepts, colors, engine, selection, groups, openGroups, conceptsOff, conceptStages });
  }, [bundle, engine, texts, selection, details, openGroups, conceptsOff, conceptStages, colors]);

  if (!panel || !view) return null;
  const { handlers } = panel;

  return {
    view,
    summary: panel.view,
    texts: panel.texts,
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
    handleToggleBaseline: () => view.conceptIds.forEach((conceptId) => setConceptOn(conceptId, view.isBaselineOnly)),
  };
};
