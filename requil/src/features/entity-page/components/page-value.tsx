import { cn } from '@shared/lib/cn';
import { WikiText } from '@features/details';

import type { PageValue as PageValueModel } from '../model/page-values';

type PageValueProps = { value: PageValueModel; onOpen: (kind: string, id: string) => void };

export const PageValue = ({ value, onOpen }: PageValueProps) => {
  if (value.type === 'link') {
    return (
      <button type="button" className="bp-page-chip bp-page-link" data-target={`${value.kind}/${value.id}`} onClick={() => onOpen(value.kind, value.id)}>
        {value.text}
      </button>
    );
  }
  if (value.type === 'tag') {
    return (
      <span className={cn('bp-page-chip', 'bp-page-tag', !!value.state && 'bp-page-state')} data-state={value.state}>
        {value.text}
      </span>
    );
  }
  if (value.type === 'chips') {
    return (
      <span className="bp-page-chips">
        {value.items.map((item, position) => (
          <PageValue key={position} value={item} onOpen={onOpen} />
        ))}
      </span>
    );
  }
  return (
    <span className="bp-page-text-value">
      <WikiText text={value.text} onOpen={onOpen} />
    </span>
  );
};
