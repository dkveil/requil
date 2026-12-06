import { useState } from 'react';
import { fillLabel, type MapPanelLabels } from '@core/views';
import { useProjectActions } from '@entities/project';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { useBriefCopy } from './use-brief-copy';

const splitBlockerOf = ({ ticked, total }: ConceptSectionView, labels: MapPanelLabels) => {
  if (!ticked.length) return labels.nothingTicked;
  return ticked.length === total ? labels.allTicked : null;
};

const stagesHintOf = ({ stages }: ConceptSectionView, labels: MapPanelLabels) => {
  const count = stages.filter((stage) => stage.id != null).length;
  return count ? fillLabel(labels.stagesPlanned, { count }) : labels.planStagesHint;
};

export const useConceptMenu = (concept: ConceptSectionView, labels: MapPanelLabels) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy(labels);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const count = concept.ticked.length;
  const splitBlocker = splitBlockerOf(concept, labels);

  return {
    briefLabel: brief.label,
    briefHint: brief.error ?? (count ? fillLabel(labels.ticked, { count }) : labels.wholeConcept),
    hasBriefError: !!brief.error,
    splitBlocker,
    splitHint: splitBlocker ?? fillLabel(labels.splitHint, { count }),
    stagesHint: stagesHintOf(concept, labels),
    isConfirmingDelete,
    handleCopyBrief: () => brief.copyBrief(() => fetchConceptBrief(concept.id, concept.ticked)),
    confirmDelete: () => setIsConfirmingDelete(true),
  };
};
