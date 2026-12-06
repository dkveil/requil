import { fillLabel, type MapPanelLabels } from '@core/views';
import { useProjectActions } from '@entities/project';
import { useCopyText } from '@features/shortcuts';
import type { StagePartView } from '../model/build-stage-parts';
import { useBriefCopy } from './use-brief-copy';

export const useStageMenu = (conceptId: string, stage: StagePartView, labels: MapPanelLabels) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy(labels);
  const address = useCopyText();
  const stageId = stage.id ?? '';

  return {
    briefLabel: brief.label,
    briefHint: brief.error ?? fillLabel(labels.stageBriefHint, { count: stage.total }),
    hasBriefError: !!brief.error,
    addressLabel: address.isCopied ? labels.copied : labels.copyAddress,
    handleCopyBrief: () => brief.copyBrief(() => fetchConceptBrief(conceptId, [], stageId)),
    handleCopyAddress: () => address.copy(stage.address),
  };
};
