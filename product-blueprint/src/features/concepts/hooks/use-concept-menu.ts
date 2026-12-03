import { useState } from 'react';
import { useProjectActions } from '@entities/project';
import { useCopyText } from '@features/shortcuts';
import type { ConceptSectionView } from '../model/build-concepts-view';

const BRIEF_LABEL = 'Copy brief for agent';
const BRIEF_PENDING_LABEL = 'Preparing brief…';
const BRIEF_COPIED_LABEL = 'Copied';
const WHOLE_CONCEPT_HINT = 'Nothing is ticked, so it covers the whole concept';
const NOTHING_TICKED_REASON = 'Tick the features to move first';
const ALL_TICKED_REASON = 'Every feature is ticked, nothing would stay here';

const countLabel = (count: number) => `${count} ticked ${count === 1 ? 'feature' : 'features'}`;

const splitBlockerOf = ({ ticked, total }: ConceptSectionView) => {
  if (!ticked.length) return NOTHING_TICKED_REASON;
  return ticked.length === total ? ALL_TICKED_REASON : null;
};

const briefLabelOf = (isCopied: boolean, isPending: boolean) => {
  if (isCopied) return BRIEF_COPIED_LABEL;
  return isPending ? BRIEF_PENDING_LABEL : BRIEF_LABEL;
};

export const useConceptMenu = (concept: ConceptSectionView) => {
  const { fetchConceptBrief } = useProjectActions();
  const { isCopied, copy } = useCopyText();
  const [isPending, setIsPending] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const tickedLabel = countLabel(concept.ticked.length);
  const splitBlocker = splitBlockerOf(concept);

  const handleCopyBrief = async () => {
    setBriefError(null);
    setIsPending(true);
    try {
      await copy(await fetchConceptBrief(concept.id, concept.ticked));
    } catch (error) {
      setBriefError(error instanceof Error ? error.message : String(error));
    }
    setIsPending(false);
  };

  return {
    briefLabel: briefLabelOf(isCopied, isPending),
    briefHint: briefError ?? (concept.ticked.length ? tickedLabel : WHOLE_CONCEPT_HINT),
    hasBriefError: !!briefError,
    splitBlocker,
    splitHint: splitBlocker ?? `Moves ${tickedLabel} to a new concept`,
    isConfirmingDelete,
    handleCopyBrief,
    confirmDelete: () => setIsConfirmingDelete(true),
  };
};
