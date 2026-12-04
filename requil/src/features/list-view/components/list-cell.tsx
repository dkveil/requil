import type { LinkField } from '@core/data';
import type { ListColumn } from '@core/views';
import { LinkIcons } from '@shared/components';
import { cn } from '@shared/lib/cn';

type ListCellProps = { column: ListColumn | undefined; text: string; state: string | null; links?: LinkField[] };

export const ListCell = ({ column, text, state, links }: ListCellProps) => (
  <td className={cn(!!column?.mono && 'bp-list-mono', !!column?.wide && 'bp-list-wide')} title={text || undefined}>
    {state != null && !!text ? (
      <span className="bp-list-status" data-state={state}>
        {text}
      </span>
    ) : (
      <span className="bp-list-cell">{text}</span>
    )}
    {!!links?.length && <LinkIcons className="bp-list-links" links={links} size={12} />}
  </td>
);
