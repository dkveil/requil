import type { BuiltState } from '@core/concepts';
import type { MapPanelLabels } from '@core/views';
import { baselineTexts } from '../model/baseline-texts';

type BaselineRowProps = { isBaselineOnly: boolean; built: BuiltState; labels: MapPanelLabels; onToggle: () => void };

export const BaselineRow = ({ isBaselineOnly, built, labels, onToggle }: BaselineRowProps) => {
  const texts = baselineTexts(isBaselineOnly, built, labels);
  return (
    <div className="bp-baseline" data-bp-tracks={built.tracks || undefined}>
      <i className="bp-concept-dot" />
      <span className="bp-baseline-text">
        <span className="bp-baseline-label">{labels.currentState}</span>
        {texts.count && <small className="bp-baseline-count">{texts.count}</small>}
      </span>
      <button
        id="bp-baseline-only"
        aria-pressed={isBaselineOnly}
        aria-disabled={texts.isDisabled || undefined}
        title={texts.title}
        onClick={texts.isDisabled ? undefined : onToggle}
      >
        {labels.only}
      </button>
    </div>
  );
};
