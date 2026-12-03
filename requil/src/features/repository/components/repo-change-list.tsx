import type { RepoInfo } from '@core/model';

type RepoChangeListProps = { info: RepoInfo };

const SHOWN_CHANGES = 8;

export const RepoChangeList = ({ info }: RepoChangeListProps) => {
  const shown = info.changed.slice(0, SHOWN_CHANGES);
  const hidden = info.changedTotal - shown.length;
  return (
    <ul className="bp-repo-changes" aria-label="Changed files">
      {shown.map((change) => (
        <li key={change.path} data-bp-change={change.status}>
          <span>{change.status}</span>
          <code>{change.path}</code>
        </li>
      ))}
      {hidden > 0 && <li className="bp-repo-changes-more">and {hidden} more</li>}
    </ul>
  );
};
