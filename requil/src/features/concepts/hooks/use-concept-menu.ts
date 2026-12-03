import { useState } from 'react';
import { useProjectActions } from '@entities/project';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { useBriefCopy } from './use-brief-copy';

const WHOLE_CONCEPT_HINT = 'Nothing is ticked, so it covers the whole concept';
const NOTHING_TICKED_REASON = 'Tick the features to move first';
const ALL_TICKED_REASON = 'Every feature is ticked, nothing would stay here';

const countLabel = (count: number) => `${count} ticked ${count === 1 ? 'feature' : 'features'}`;

const splitBlockerOf = ({ ticked, total }: ConceptSectionView) => {
  if (!ticked.length) return NOTHING_TICKED_REASON;
  return ticked.length === total ? ALL_TICKED_REASON : null;
};

const stagesHintOf = ({ stages }: ConceptSectionView) => {
  const count = stages.filter((stage) => stage.id != null).length;
  if (!count) return 'Divide the concept into stages of work';
  return `${count} ${count === 1 ? 'stage' : 'stages'} planned`;
};

export const useConceptMenu = (concept: ConceptSectionView) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy();
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const tickedLabel = countLabel(concept.ticked.length);
  const splitBlocker = splitBlockerOf(concept);

  return {
    briefLabel: brief.label,
    briefHint: brief.error ?? (concept.ticked.length ? tickedLabel : WHOLE_CONCEPT_HINT),
    hasBriefError: !!brief.error,
    splitBlocker,
    splitHint: splitBlocker ?? `Moves ${tickedLabel} to a new concept`,
    stagesHint: stagesHintOf(concept),
    isConfirmingDelete,
    handleCopyBrief: () => brief.copyBrief(() => fetchConceptBrief(concept.id, concept.ticked)),
    confirmDelete: () => setIsConfirmingDelete(true),
  };
};
