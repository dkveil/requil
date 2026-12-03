import type { SwitchesPanelConfig } from '@core/views';

import { useCopyChoices } from '../hooks/use-copy-choices';
import type { SwitchesPanelHandlers } from '../hooks/use-switches-panel';
import type { SwitchesView } from '../model/build-switches-view';

type SwitchesSummaryProps = { view: SwitchesView; texts: SwitchesPanelConfig; handlers: SwitchesPanelHandlers };

export const SwitchesSummary = ({ view, texts, handlers }: SwitchesSummaryProps) => {
  const { label, handleCopy } = useCopyChoices(texts.copyKey, texts.copy, texts.copied);
  return (
    <div id="bp-summary">
      {view.hasOpenQuestions && (
        <button id="bp-open-questions" className="bp-open-questions" onClick={handlers.handleToggleOpenQuestions}>
          {texts.openTotal} <b>{view.openTotal}</b>
        </button>
      )}
      <span>
        {texts.balance} <b>{view.balance}</b>
      </span>
      <button id="bp-copy-choices" onClick={handleCopy}>
        {label}
      </button>
    </div>
  );
};
