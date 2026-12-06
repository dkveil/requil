import type { SyntheticEvent } from 'react';
import type { AreaConceptPlan } from '@core/concepts';
import { fillLabel, type PlanDialogLabels } from '@core/views';
import { EditorFieldList } from '@features/entity-editor';
import type { AreaSwitchModel } from '../hooks/use-area-switch';

type AreaSwitchSectionProps = { model: AreaSwitchModel; isOpen: boolean; nested: string[]; texts: PlanDialogLabels; onToggle: (isOpen: boolean) => void };

const quotedList = (names: string[]) => names.map((name) => `“${name}”`).join(', ');

const switchLine = (texts: PlanDialogLabels, plan: AreaConceptPlan, kind: string) =>
  plan.areaSwitch.isNew
    ? fillLabel(texts.switchNew, { kind, name: plan.areaSwitch.name, id: plan.areaSwitch.id })
    : fillLabel(texts.switchReused, { kind, name: plan.areaSwitch.name });

export const AreaSwitchSection = ({ model, isOpen, nested, texts, onToggle }: AreaSwitchSectionProps) => {
  const plan = model.planned?.plan ?? null;
  const kind = model.switchKindName;
  return (
    <details className="bp-area-switch" open={isOpen} onToggle={(event: SyntheticEvent<HTMLDetailsElement>) => onToggle(event.currentTarget.open)}>
      <summary data-bp-action="switchable">{texts.switchable}</summary>
      <p className="bp-dialog-lead">{fillLabel(texts.switchLead, { kind })}</p>
      {isOpen && (
        <div className="bp-area-switch-body">
          <label className="bp-editor-field">
            <span>
              {fillLabel(texts.switchName, { kind })}
              <b>*</b>
            </span>
            <input required data-bp-field="name" value={model.name} onChange={(event) => model.setName(event.target.value)} />
          </label>
          {plan && (
            <ul className="bp-area-summary" aria-live="polite">
              <li data-bp-summary="switch">{switchLine(texts, plan, kind)}</li>
              {!!plan.joined.length && <li data-bp-summary="joined">{fillLabel(texts.switchJoined, { items: quotedList(plan.joined.map((item) => item.name)) })}</li>}
              {!!plan.moves.length && (
                <li data-bp-summary="moves">
                  {fillLabel(texts.switchMoves, { items: plan.moves.map((move) => fillLabel(texts.switchMoveItem, { name: move.name, concept: move.conceptName })).join(', ') })}
                </li>
              )}
              {!!nested.length && (
                <li data-bp-summary="nested" className="bp-area-warning">
                  {fillLabel(texts.switchNested, { items: nested.join(', ') })}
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
