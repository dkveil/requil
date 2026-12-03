import type { Finding } from '@core/model';
import { useCopyText } from '@features/shortcuts';

type FindingItemProps = { finding: Finding; onOpen: (kind: string, id: string) => void };

const LEVEL_LABELS = { error: 'error', warning: 'warning' } as const;

export const FindingItem = ({ finding, onOpen }: FindingItemProps) => {
  const { isCopied, copy } = useCopyText();
  const location = [finding.file, finding.path].filter(Boolean).join(' · ');
  const copied = [finding.file, finding.path].filter(Boolean).join(' ');
  const { kind, id } = finding;
  return (
    <li className={`bp-finding-${finding.level}`}>
      <span>{LEVEL_LABELS[finding.level]}</span>
      <b>{finding.message}</b>
      {!!location && <small>{location}</small>}
      {(!!location || (!!kind && !!id)) && (
        <div className="bp-finding-actions">
          {!!kind && !!id && (
            <button type="button" onClick={() => onOpen(kind, id)}>
              Show {kind}/{id}
            </button>
          )}
          {!!location && (
            <button type="button" onClick={() => copy(copied)}>
              {isCopied ? 'Copied' : 'Copy path'}
            </button>
          )}
        </div>
      )}
    </li>
  );
};
