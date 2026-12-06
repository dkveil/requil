import { useMemo, type CSSProperties } from 'react';
import { fillLabel } from '@core/views';
import { useBundle, useLitStages, useProjectActions } from '@entities/project';
import { useMapLabels } from '../hooks/use-map-labels';
import { resolveConceptColors } from '../model/concept-palette';
import { litPartsOf } from '../model/lit-parts';
import '../concepts.css';

const NO_CONCEPTS: never[] = [];

export const LitStagesBar = () => {
  const concepts = useBundle()?.concepts ?? NO_CONCEPTS;
  const litStages = useLitStages();
  const labels = useMapLabels();
  const { toggleLitStage, setLitStages } = useProjectActions();
  const parts = useMemo(() => litPartsOf(concepts, litStages, resolveConceptColors(concepts), labels.notPlanned), [concepts, litStages, labels.notPlanned]);
  if (!parts.length) return null;
  return (
    <div id="bp-lit-stages" role="group" aria-label={labels.lit}>
      <span className="bp-lit-label">{labels.lit}</span>
      {parts.map((part) => (
        <span key={part.address} className="bp-lit-chip" data-bp-address={part.address} title={`${part.conceptName} · ${part.name}`} style={{ '--bp-concept': part.color } as CSSProperties}>
          <i aria-hidden="true" />
          <span>{part.name}</span>
          <button type="button" data-bp-action="unlight-stage" aria-label={fillLabel(labels.unlight, { stage: part.name })} title={fillLabel(labels.unlight, { stage: part.name })} onClick={() => toggleLitStage(part.address)}>
            ×
          </button>
        </span>
      ))}
      {parts.length > 1 && (
        <button type="button" className="bp-lit-clear" data-bp-action="clear-highlight" onClick={() => setLitStages([])}>
          {labels.clear}
        </button>
      )}
    </div>
  );
};
