import type { RepoInfo } from '@core/model';
import { Icon } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useRepoMenuSection } from '../hooks/use-repo-menu-section';
import { repoBranchLabel, repoDetail, repoStateParts } from '../model/repo-summary';
import { RepoMenuItem } from './repo-menu-item';
import '../repository.css';

type RepoMenuSectionProps = { onDone: () => void };

const statusTitle = (info: RepoInfo) =>
  [
    `Repository: ${repoBranchLabel(info)}`,
    info.remoteUrl,
    info.lastCommit && `Last project commit: ${info.lastCommit.subject} (${info.lastCommit.hash.slice(0, 7)})`,
  ]
    .filter(Boolean)
    .join('\n');

export const RepoMenuSection = ({ onDone }: RepoMenuSectionProps) => {
  const section = useRepoMenuSection({ onDone });
  if (!section.info || !section.items) return null;
  const { info, items } = section;
  const detail = repoDetail(info);
  return (
    <div role="group" aria-label="Repository" className="bp-repo-menu">
      <hr />
      <div className="bp-repo-row">
        <p className="bp-repo-state" data-bp-repo-status title={statusTitle(info)}>
          <Icon name="branch" />
          <b>{repoBranchLabel(info)}</b>
          {repoStateParts(info).map((part) => (
            <span key={part.key} data-bp-repo-part={part.key} title={part.title}>
              {part.text}
            </span>
          ))}
        </p>
        {section.actions.map((action) => (
          <RepoMenuItem
            key={action}
            action={action}
            state={items[action]}
            isBusy={action === 'check' && section.isChecking}
            onClick={section.handlers[action]}
          />
        ))}
      </div>
      {detail && (
        <small className={cn('bp-repo-detail', detail.isError && 'bp-menu-error')} data-bp-repo-detail>
          {detail.text}
        </small>
      )}
    </div>
  );
};
