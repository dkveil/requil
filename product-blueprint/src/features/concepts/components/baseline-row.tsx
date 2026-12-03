type BaselineRowProps = { isBaselineOnly: boolean; onToggle: () => void };

const BASELINE_LABEL = 'Current state';
const ONLY_LABEL = 'Only';
const ONLY_TITLE = 'Show only the current state and hide every concept';
const ALL_TITLE = 'Show the concepts again';

export const BaselineRow = ({ isBaselineOnly, onToggle }: BaselineRowProps) => (
  <div className="bp-baseline">
    <i className="bp-concept-dot" />
    <span>{BASELINE_LABEL}</span>
    <button id="bp-baseline-only" aria-pressed={isBaselineOnly} title={isBaselineOnly ? ALL_TITLE : ONLY_TITLE} onClick={onToggle}>
      {ONLY_LABEL}
    </button>
  </div>
);
