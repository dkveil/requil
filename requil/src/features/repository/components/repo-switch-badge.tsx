import { useRepoInfo } from '@entities/project';
import { countLabel } from '../model/repo-summary';
import '../repository.css';

export const RepoSwitchBadge = () => {
  const info = useRepoInfo();
  if (!info) return null;
  const behind = info.upstream ? info.behind : 0;
  return (
    <>
      {behind > 0 && (
        <i className="bp-repo-badge" data-bp-repo-badge="behind" title={`${countLabel(behind, 'new commit', 'new commits')} to pull`}>
          ↓{behind}
        </i>
      )}
      {info.changedTotal > 0 && (
        <i
          className="bp-repo-badge-dot"
          data-bp-repo-badge="changed"
          title={`${countLabel(info.changedTotal, 'changed file', 'changed files')} in the project, not committed`}
        />
      )}
    </>
  );
};
