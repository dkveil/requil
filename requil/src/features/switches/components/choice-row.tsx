import { cn } from '@shared/lib/cn';

import type { SwitchesPanelHandlers } from '../hooks/use-switches-panel';
import type { ChoiceRowView } from '../model/build-switches-view';
import { OpenBadge } from './open-badge';

type ChoiceRowProps = { row: ChoiceRowView; detailsText: string; handlers: SwitchesPanelHandlers };

export const ChoiceRow = ({ row, detailsText, handlers }: ChoiceRowProps) => (
  <div className={cn('bp-row', 'bp-choice', row.isOpen && 'bp-open')} data-feature={row.id}>
    <div className="bp-choice-body">
      <span>{row.name}</span>
      <div className="bp-segments" role="radiogroup" aria-label={row.name}>
        {row.options.map((option) => (
          <button key={option.id} role="radio" aria-checked={option.isActive ? 'true' : 'false'} data-option={option.id} onClick={() => handlers.handlePickOption(option.id)}>
            {option.label}
          </button>
        ))}
      </div>
      <small>{row.cost}</small>
      <OpenBadge text={row.badge} />
    </div>
    <button className="bp-more" data-details={row.id} aria-label={row.detailsLabel} onClick={() => handlers.handleToggleDetails(row.id)}>
      {detailsText}
    </button>
  </div>
);
