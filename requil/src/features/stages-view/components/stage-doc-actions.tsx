import type { ReactNode } from 'react';
import type { StagesLabels } from '@core/views';
import { useProjectActions } from '@entities/project';
import { useBriefCopy, useBuiltPrompt } from '@features/concepts';
import type { StageNavigation } from '../hooks/use-stage-navigation';

type StageDocActionsProps = { conceptId: string; stageId: string; labels: StagesLabels; navigation: StageNavigation; children?: ReactNode };

export const StageDocActions = ({ conceptId, stageId, labels, navigation, children }: StageDocActionsProps) => {
  const { fetchConceptBrief } = useProjectActions();
  const brief = useBriefCopy(labels);
  const prompt = useBuiltPrompt(conceptId, stageId);
  return (
    <div className="bp-stage-doc-actions">
      <button type="button" data-bp-action="copy-stage-brief" onClick={() => void brief.copyBrief(() => fetchConceptBrief(conceptId, [], stageId))}>
        <span aria-live="polite">{brief.label}</span>
      </button>
      {prompt.canCopy && (
        <button type="button" data-bp-action="copy-built-prompt" title={labels.builtPromptHint} onClick={() => void prompt.copyPrompt()}>
          <span aria-live="polite">{prompt.isCopied ? labels.copied : labels.builtPrompt}</span>
        </button>
      )}
      {navigation.hasTree && (
        <button type="button" data-bp-action="show-map-after" onClick={() => navigation.showMapAfter(stageId)}>
          {labels.showMapAfter}
        </button>
      )}
      {children}
      {brief.error && (
        <small className="bp-stage-doc-error" role="alert">
          {brief.error}
        </small>
      )}
    </div>
  );
};
