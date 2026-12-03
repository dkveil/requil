import type { RepoInfo } from '@core/model';
import { useRepoMenuSection } from '../hooks/use-repo-menu-section';
import { repoStatusLine } from '../model/repo-summary';
import { RepoMenuItem } from './repo-menu-item';
import '../repository.css';

type RepoMenuSectionProps = { onDone: () => void };

const statusTitle = (info: RepoInfo) =>
  [info.remoteUrl, info.lastCommit && `Last project commit: ${info.lastCommit.subject} (${info.lastCommit.hash.slice(0, 7)})`].filter(Boolean).join('\n');

export const RepoMenuSection = ({ onDone }: RepoMenuSectionProps) => {
  const section = useRepoMenuSection({ onDone });
  if (!section.info || !section.items) return null;
  const { info, items } = section;
  return (
    <div role="group" aria-labelledby="bp-repo-menu-title" className="bp-repo-menu">
      <hr />
      <h3 id="bp-repo-menu-title">Repository</h3>
      <p className="bp-repo-menu-status" data-bp-repo-status title={statusTitle(info)}>
        {repoStatusLine(info)}
        {info.fetchError && <small className="bp-menu-error">{info.fetchError}</small>}
      </p>
      <RepoMenuItem
        action="repo-check"
        label={section.isChecking ? 'Checking…' : 'Check for changes'}
        state={items.check}
        onClick={section.handleCheck}
      />
      <RepoMenuItem action="repo-pull" label="Pull" state={items.pull} onClick={section.handlePull} />
      <RepoMenuItem action="repo-commit" label="Commit…" state={items.commit} onClick={section.handleCommit} />
      <RepoMenuItem action="repo-push" label="Push…" state={items.push} onClick={section.handlePush} />
    </div>
  );
};
