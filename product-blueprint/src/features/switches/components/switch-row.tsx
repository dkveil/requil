import { cn } from '@shared/lib/cn';

import type { SwitchesPanelHandlers } from '../hooks/use-switches-panel';
import type { SwitchRowView } from '../model/build-switches-view';
import { OpenBadge } from './open-badge';

type SwitchRowProps = { row: SwitchRowView; detailsText: string; handlers: SwitchesPanelHandlers };

export const SwitchRow = ({ row, detailsText, handlers }: SwitchRowProps) => (
  <div className={cn('bp-row', row.isOpen && 'bp-open')} data-feature={row.id}>
    <label>
      <input type="checkbox" value={row.id} checked={row.isOn} onChange={(event) => handlers.handleToggleSwitch(row.id, event.target.checked)} />
      <span>
        {row.name}
        <small>{row.cost}</small>
        <OpenBadge text={row.badge} />
      </span>
    </label>
    <button className="bp-more" data-details={row.id} aria-label={row.detailsLabel} onClick={() => handlers.handleToggleDetails(row.id)}>
      {detailsText}
    </button>
  </div>
);
