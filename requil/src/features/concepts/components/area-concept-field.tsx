import type { ConceptDef } from '@core/model';
import { NEW_CONCEPT, type AreaStageDraft } from '../model/area-stage-draft';

type AreaConceptFieldProps = {
  concepts: ConceptDef[];
  draft: AreaStageDraft;
  placeholder: string;
  canCreate: boolean;
  onChange: (patch: Partial<AreaStageDraft>) => void;
};

const LABEL_ID = 'bp-area-concept-label';

export const AreaConceptField = ({ concepts, draft, placeholder, canCreate, onChange }: AreaConceptFieldProps) => (
  <div className="bp-area-row">
    <span className="bp-area-label" id={LABEL_ID}>
      Concept
    </span>
    <div className="bp-area-control bp-area-concept">
      <select aria-labelledby={LABEL_ID} data-bp-field="concept" value={draft.concept} onChange={(event) => onChange({ concept: event.target.value })}>
        {concepts.map((concept) => (
          <option key={concept.id} value={concept.id}>
            {concept.name}
          </option>
        ))}
        {canCreate && <option value={NEW_CONCEPT}>New concept…</option>}
      </select>
      {draft.concept === NEW_CONCEPT && (
        <input
          aria-label="Name of the new concept"
          data-bp-field="concept-name"
          value={draft.conceptName}
          placeholder={placeholder}
          onChange={(event) => onChange({ conceptName: event.target.value })}
        />
      )}
    </div>
  </div>
);
