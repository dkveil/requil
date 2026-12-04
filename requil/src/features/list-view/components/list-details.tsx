import { formatAddress } from '@core/index';
import type { Bundle } from '@core/model';
import { EntityEditor } from '@features/entity-editor';
import { RelationsBlock, WikiText } from '@features/details';
import { requestEntityDelete } from '@features/entity-lifecycle';
import type { ListViewConfig } from '@core/views';
import { useListDetails } from '../hooks/use-list-details';
import type { DisplayContext } from '../model/display-value';
import type { ListRow } from '../model/list-rows';
import { DetailsFields } from './details-fields';
import { ListDetailsNav } from './list-details-nav';
import { EvidenceList } from './evidence-list';

type ListDetailsProps = {
  bundle: Bundle;
  config: ListViewConfig;
  row: ListRow;
  siblings: { hasPrevious: boolean; hasNext: boolean };
  onStep: (step: number) => void;
  onClose: () => void;
};

export const ListDetails = ({ bundle, config, row, siblings, onStep, onClose }: ListDetailsProps) => {
  const { kind, subtitle, evidence, relations, relationActions, isEditable, isEditing, setIsEditing, optionLabel, handleNavigate } = useListDetails({ bundle, config, row });
  const { labels, common } = config;
  const context: DisplayContext = { bundle, title: config.title };
  return (
    <aside className="bp-list-details" style={{ width: config.detailsWidth }} data-kind={row.kind} data-id={row.id}>
      <header>
        <div>
          <h2>{row.title}</h2>
          <p>
            <span>{kind?.name ?? row.kind}</span> <code>{row.id}</code>
            {!!row.state && <em className="bp-list-state" data-state={row.state}>{row.state}</em>}
          </p>
          <ListDetailsNav address={formatAddress(row.kind, row.id)} hasPrevious={siblings.hasPrevious} hasNext={siblings.hasNext} onStep={onStep} />
        </div>
        {isEditable && !isEditing && (
          <>
            <button type="button" className="bp-list-edit" onClick={() => setIsEditing(true)}>
              {labels.edit}
            </button>
            <button type="button" className="bp-list-edit bp-list-delete" onClick={() => requestEntityDelete({ kind: row.kind, id: row.id })}>
              {labels.delete}
            </button>
          </>
        )}
        <button type="button" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </header>
      <div className="bp-list-body">
        {!!row.addedBy && (
          <p className="bp-list-note">
            {labels.addedBy}: {row.addedBy}
          </p>
        )}
        {isEditing && kind && row.entity ? (
          <EntityEditor bundle={bundle} kind={kind} entity={row.entity} stateKey={common.state} optionLabel={optionLabel} onClose={() => setIsEditing(false)} />
        ) : (
          <>
            {!!subtitle && (
              <p className="bp-list-lead">
                <WikiText text={subtitle} brokenTitle={relationActions.brokenLinkTitle} onOpen={handleNavigate} />
              </p>
            )}
            {kind && <DetailsFields context={context} kind={kind} row={row} hiddenKeys={[common.state, common.evidence]} readOnlyLabel={labels.readOnly} onNavigate={handleNavigate} />}
            <EvidenceList label={labels.evidence} value={evidence} />
            {relations && (
              <div className="bp-list-field bp-list-relations">
                <RelationsBlock title={relations.title} sections={relations.sections} actions={relationActions} />
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
