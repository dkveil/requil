import type { ConceptDef } from '@core/model';
import { NEW_CONCEPT, NEW_STAGE, NO_STAGE, type AreaTargetDraft } from '../model/area-plan-request';

type AreaPlanTargetProps = { concepts: ConceptDef[]; target: AreaTargetDraft; name: string; onChange: (patch: Partial<AreaTargetDraft>) => void };

export const AreaPlanTarget = ({ concepts, target, name, onChange }: AreaPlanTargetProps) => {
  const chosen = concepts.find((concept) => concept.id === target.concept);
  return (
    <div className="bp-area-target">
      <label>
        Concept
        <select data-bp-field="concept" value={target.concept} onChange={(event) => onChange({ concept: event.target.value, stage: NO_STAGE })}>
          <option value={NEW_CONCEPT}>New concept</option>
          {concepts.map((concept) => (
            <option key={concept.id} value={concept.id}>
              {concept.name}
            </option>
          ))}
        </select>
      </label>
      {target.concept === NEW_CONCEPT && (
        <label>
          Concept name
          <input data-bp-field="concept-name" value={target.conceptName} placeholder={name} onChange={(event) => onChange({ conceptName: event.target.value })} />
        </label>
      )}
      <label>
        Stage
        <select data-bp-field="stage" value={target.stage} onChange={(event) => onChange({ stage: event.target.value })}>
          <option value={NO_STAGE}>No stage</option>
          {(chosen?.stages ?? []).map((stage, position) => (
            <option key={stage.id} value={stage.id}>
              {position + 1}. {stage.name}
            </option>
          ))}
          <option value={NEW_STAGE}>New stage at the end…</option>
        </select>
      </label>
      {target.stage === NEW_STAGE && (
        <label>
          Stage name
          <input required data-bp-field="stage-name" value={target.stageName} onChange={(event) => onChange({ stageName: event.target.value })} />
        </label>
      )}
    </div>
  );
};
