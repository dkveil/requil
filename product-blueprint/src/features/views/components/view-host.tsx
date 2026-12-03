import { useActiveView, useFindings, useViewEpoch } from '@entities/project';
import { ActiveView } from './active-view';

const VIEWS_DIR_PREFIX = 'views/';

const NoViews = () => {
  const viewErrors = useFindings().filter((finding) => finding.level === 'error' && finding.file?.startsWith(VIEWS_DIR_PREFIX));
  if (!viewErrors.length) {
    return (
      <section className="bp-shell-message">
        <p>This project has no views yet. Add one with the + button in the tab bar.</p>
      </section>
    );
  }
  return (
    <section className="bp-shell-message" role="alert">
      <p>No view loaded correctly. Fix these files:</p>
      <ul>
        {viewErrors.map((finding, index) => (
          <li key={`${finding.file ?? ''}:${index}`}>
            <code>{finding.file}</code> {finding.message}
          </li>
        ))}
      </ul>
    </section>
  );
};

export const ViewHost = () => {
  const view = useActiveView();
  const epoch = useViewEpoch();
  if (!view) return <NoViews />;
  return <ActiveView view={view} epoch={epoch} />;
};
