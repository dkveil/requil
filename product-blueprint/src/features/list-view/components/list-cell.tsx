import type { ListColumn } from '@core/views';
import { cn } from '@shared/lib/cn';

type ListCellProps = { column: ListColumn | undefined; text: string; state: string | null };

export const ListCell = ({ column, text, state }: ListCellProps) => (
  <td className={cn(!!column?.mono && 'bp-list-mono', !!column?.wide && 'bp-list-wide')} title={text || undefined}>
    {state != null && !!text ? (
      <span className="bp-list-status" data-state={state}>
        {text}
      </span>
    ) : (
      <span className="bp-list-cell">{text}</span>
    )}
  </td>
);
