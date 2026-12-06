import type { SwitchesPanelHandlers } from '../hooks/use-switches-panel';
import type { SwitchesGroupView } from '../model/build-switches-view';
import { ChoiceRow } from './choice-row';
import { SwitchRow } from './switch-row';

type SwitchGroupProps = { group: SwitchesGroupView; detailsText: string; handlers: SwitchesPanelHandlers };

export const SwitchGroup = ({ group, detailsText, handlers }: SwitchGroupProps) => (
  <details data-group={group.name} open={group.isOpen} onToggle={(event) => handlers.handleGroupToggle(group.name, event.currentTarget.open)}>
    <summary>
      {group.name}
      <span title={group.counterHint} aria-label={group.counterHint}>
        {group.counter}
      </span>
    </summary>
    <div>
      {group.rows.map((row) =>
        row.type === 'switch' ? (
          <SwitchRow key={row.id} row={row} detailsText={detailsText} handlers={handlers} />
        ) : (
          <ChoiceRow key={`choice:${row.name}`} row={row} detailsText={detailsText} handlers={handlers} />
        ),
      )}
    </div>
  </details>
);
