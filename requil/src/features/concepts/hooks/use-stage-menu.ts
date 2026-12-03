import { useProjectActions } from '@entities/project';
import { useCopyText } from '@features/shortcuts';
import type { StagePartView } from '../model/build-stage-parts';
import { useBriefCopy } from './use-brief-copy';

const ADDRESS_LABEL = 'Copy address';
const ADDRESS_COPIED_LABEL = 'Copied';

const featureCount = (count: number) => `${count} ${count === 1 ? 'feature' : 'features'}`;

export const useStageMenu = (conceptId: string, stage: StagePartView) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy();
  const address = useCopyText();
  const stageId = stage.id ?? '';

  return {
    briefLabel: brief.label,
    briefHint: brief.error ?? `Covers the ${featureCount(stage.total)} of this stage`,
    hasBriefError: !!brief.error,
    addressLabel: address.isCopied ? ADDRESS_COPIED_LABEL : ADDRESS_LABEL,
    handleCopyBrief: () => brief.copyBrief(() => fetchConceptBrief(conceptId, [], stageId)),
    handleCopyAddress: () => address.copy(stage.address),
  };
};
