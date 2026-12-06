import type { SyntheticEvent } from 'react';
import type { AreaConceptPlan } from '@core/concepts';
import { EditorFieldList } from '@features/entity-editor';
import type { AreaSwitchModel } from '../hooks/use-area-switch';

type AreaSwitchSectionProps = { model: AreaSwitchModel; isOpen: boolean; nested: string[]; onToggle: (isOpen: boolean) => void };

const quoted = (text: string) => `“${text}”`;

const switchLine = (plan: AreaConceptPlan, kindName: string) =>
  plan.areaSwitch.isNew
    ? `A new ${kindName} ${quoted(plan.areaSwitch.name)} (${plan.areaSwitch.id}) is created, on by default, and becomes the condition of the first step.`
    : `The first step already has the ${kindName} ${quoted(plan.areaSwitch.name)}; it is used and nothing new is created.`;

export const AreaSwitchSection = ({ model, isOpen, nested, onToggle }: AreaSwitchSectionProps) => {
  const plan = model.planned?.plan ?? null;
  const kindName = model.switchKindName;
  return (
    <details className="bp-area-switch" open={isOpen} onToggle={(event: SyntheticEvent<HTMLDetailsElement>) => onToggle(event.currentTarget.open)}>
      <summary data-bp-action="switchable">Also make this area switchable</summary>
      <p className="bp-dialog-lead">With its own {kindName}, the concept can show or hide this area in every view at once, not only on these paths.</p>
      {isOpen && (
        <div className="bp-area-switch-body">
          <label className="bp-editor-field">
            <span>
              {kindName} name<b>*</b>
            </span>
            <input required data-bp-field="name" value={model.name} onChange={(event) => model.setName(event.target.value)} />
          </label>
          {plan && (
            <ul className="bp-area-summary" aria-live="polite">
              <li data-bp-summary="switch">{switchLine(plan, kindName)}</li>
              {!!plan.joined.length && <li data-bp-summary="joined">Already used inside the area, joining too: {plan.joined.map((item) => quoted(item.name)).join(', ')}.</li>}
              {!!plan.moves.length && (
                <li data-bp-summary="moves">Leaving another concept: {plan.moves.map((move) => `${quoted(move.name)} from ${quoted(move.conceptName)}`).join(', ')}.</li>
              )}
              {!!nested.length && (
                <li data-bp-summary="nested" className="bp-area-warning">
                  Hiding this concept also hides: {nested.join(', ')}.
                </li>
              )}
            </ul>
          )}
          {model.needsSwitch && <EditorFieldList fields={model.fields} moreFields={model.moreFields} draft={model.draft} errors={model.errors} isAutoFocus={false} onChange={model.handleFieldChange} />}
        </div>
      )}
    </details>
  );
};
