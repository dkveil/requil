import type { BoardLabels } from '@core/views';
import { useCopyText } from '@features/shortcuts';

type BoardEmptyStateProps = { labels: BoardLabels; prompt: string; canAdd: boolean; onAdd: () => void };

export const BoardEmptyState = ({ labels, prompt, canAdd, onAdd }: BoardEmptyStateProps) => {
  const { isCopied, copy } = useCopyText();
  return (
    <section className="bp-board-empty" aria-label={labels.empty}>
      <h2>{labels.empty}</h2>
      <p>{labels.emptyHint}</p>
      <div className="bp-board-empty-actions">
        {canAdd && (
          <button type="button" className="bp-primary" data-bp-action="add-card" onClick={onAdd}>
            {labels.addCard}
          </button>
        )}
        <button type="button" data-bp-action="copy-prompt" onClick={() => void copy(prompt)}>
          {isCopied ? labels.copied : labels.copyPrompt}
        </button>
      </div>
    </section>
  );
};
