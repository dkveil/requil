import type { BuiltState } from '@core/concepts';
import { baselineTexts } from '../model/baseline-texts';

type BaselineRowProps = { isBaselineOnly: boolean; built: BuiltState; onToggle: () => void };

const BASELINE_LABEL = 'Current state';
const ONLY_LABEL = 'Only';

export const BaselineRow = ({ isBaselineOnly, built, onToggle }: BaselineRowProps) => {
  const texts = baselineTexts(isBaselineOnly, built);
  return (
    <div className="bp-baseline" data-bp-tracks={built.tracks || undefined}>
      <i className="bp-concept-dot" />
      <span>{BASELINE_LABEL}</span>
      {texts.count && <small className="bp-baseline-count">{texts.count}</small>}
      <button
        id="bp-baseline-only"
        aria-pressed={isBaselineOnly}
        aria-disabled={texts.isDisabled || undefined}
        title={texts.title}
        onClick={texts.isDisabled ? undefined : onToggle}
      >
        {ONLY_LABEL}
      </button>
    </div>
  );
};
