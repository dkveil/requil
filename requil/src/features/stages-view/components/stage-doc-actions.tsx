import { BUILT_PROMPT_TEXTS, useBriefCopy, useBuiltPrompt } from '@features/concepts';
import { useProjectActions } from '@entities/project';
import type { StageNavigation } from '../hooks/use-stage-navigation';

type StageDocActionsProps = { conceptId: string; stageId: string; navigation: StageNavigation };

export const StageDocActions = ({ conceptId, stageId, navigation }: StageDocActionsProps) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy();
  const prompt = useBuiltPrompt(conceptId, stageId);
  return (
    <div className="bp-stage-doc-actions">
      <button type="button" data-bp-action="copy-stage-brief" onClick={() => void brief.copyBrief(() => fetchConceptBrief(conceptId, [], stageId))}>
        <span aria-live="polite">{brief.label}</span>
      </button>
      {prompt.canCopy && (
        <button type="button" data-bp-action="copy-built-prompt" title={BUILT_PROMPT_TEXTS.hint} onClick={() => void prompt.copyPrompt()}>
          <span aria-live="polite">{prompt.isCopied ? BUILT_PROMPT_TEXTS.copied : BUILT_PROMPT_TEXTS.label}</span>
        </button>
      )}
      {navigation.hasTree && (
        <button type="button" data-bp-action="show-map-after" onClick={() => navigation.showMapAfter(stageId)}>
          Show the map after this stage
        </button>
      )}
      {brief.error && (
        <small className="bp-stage-doc-error" role="alert">
          {brief.error}
        </small>
      )}
    </div>
  );
};
