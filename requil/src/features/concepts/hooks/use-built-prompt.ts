import { findStage } from '@core/concepts';
import { buildBuiltPrompt } from '@core/mapping';
import { useBundle } from '@entities/project';
import { useCopyText } from '@features/shortcuts';

export const useBuiltPrompt = (conceptId: string, stageId: string) => {
  const bundle = useBundle();
  const { isCopied, copy } = useCopyText();
  const concept = bundle?.concepts.find((candidate) => candidate.id === conceptId) ?? null;
  const stage = concept ? findStage(concept, stageId) : null;
  return {
    isCopied,
    canCopy: !!bundle && !!concept && !!stage,
    copyPrompt: () => (bundle && concept && stage ? copy(buildBuiltPrompt({ bundle, concept, stage })) : Promise.resolve()),
  };
};
