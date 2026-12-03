import type { FindingLevel } from '@core/model';
import { useFindings, useProjectActions } from '@entities/project';
import { FindingItem } from './finding-item';
import { usePanelFocus } from './use-panel-focus';

type FindingsPanelProps = { onClose: () => void };

const LEVEL_GROUPS: { level: FindingLevel; title: string }[] = [
  { level: 'error', title: 'Errors' },
  { level: 'warning', title: 'Warnings' },
];

export const FindingsPanel = ({ onClose }: FindingsPanelProps) => {
  const findings = useFindings();
  const { navigate } = useProjectActions();
  const panelRef = usePanelFocus<HTMLElement>(onClose);
  const handleOpen = (kind: string, id: string) => {
    onClose();
    navigate({ kind, id });
  };
  const groups = LEVEL_GROUPS.map((group) => ({ ...group, items: findings.filter((finding) => finding.level === group.level) }));
  return (
    <aside ref={panelRef} id="bp-findings" aria-labelledby="bp-findings-title" tabIndex={-1}>
      <header>
        <h2 id="bp-findings-title">
          Load findings <span className="bp-findings-count">{findings.length}</span>
        </h2>
        <button type="button" title="Close" aria-label="Close findings" onClick={onClose}>
          &times;
        </button>
      </header>
      {!findings.length && (
        <div className="bp-findings-empty">
          <p>
            <b>The project loaded with no findings.</b>
          </p>
          <p>
            Run the full validation and refresh the index with <code>node bin/blueprint.mjs check &lt;directory&gt;</code>.
          </p>
        </div>
      )}
      {!!findings.length && (
        <p className="bp-findings-summary">
          {groups.map((group) => (
            <span key={group.level} className={`bp-findings-tally bp-finding-${group.level}`}>
              {group.title} <b>{group.items.length}</b>
            </span>
          ))}
        </p>
      )}
      {groups
        .filter((group) => group.items.length)
        .map((group) => (
          <section key={group.level} aria-labelledby={`bp-findings-${group.level}`}>
            <h3 id={`bp-findings-${group.level}`}>
              {group.title} <span className="bp-findings-count">{group.items.length}</span>
            </h3>
            <ul>
              {group.items.map((finding, index) => (
                <FindingItem key={`${finding.code}:${finding.file ?? ''}:${index}`} finding={finding} onOpen={handleOpen} />
              ))}
            </ul>
          </section>
        ))}
    </aside>
  );
};
