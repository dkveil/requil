import { Icon } from '@shared/components';
import { useCopyText } from '@features/shortcuts';
import type { StageEdit, StageTextField } from '../hooks/use-stage-edit';
import type { StageNavigation } from '../hooks/use-stage-navigation';
import type { StageDocSection } from '../model/build-stages-doc';
import { StageDocActions } from './stage-doc-actions';
import { StageScope } from './stage-scope';
import { StageStatus } from './stage-status';
import { StageText } from './stage-text';

type StageDocProps = { conceptId: string; stage: StageDocSection; edit: StageEdit; navigation: StageNavigation };

const TEXT_LABELS: Record<StageTextField, { label: string; add: string }> = {
  summary: { label: 'Summary', add: 'Add a summary' },
  notes: { label: 'Notes', add: 'Add notes: goals, decisions, open questions' },
};

export const StageDoc = ({ conceptId, stage, edit, navigation }: StageDocProps) => {
  const address = useCopyText();
  const headingId = `bp-stage-doc-${conceptId}-${stage.key}`;
  const stageId = stage.id;
  const text = (field: StageTextField) =>
    stageId ? (
      <StageText
        field={field}
        value={stage[field]}
        label={TEXT_LABELS[field].label}
        addLabel={TEXT_LABELS[field].add}
        isEditing={edit.editing?.stageId === stageId && edit.editing.field === field}
        isPending={edit.isPending}
        error={edit.error}
        onEdit={() => edit.start(stageId, field)}
        onSave={(value) => void edit.save(value)}
        onCancel={edit.cancel}
        onOpen={navigation.openEntity}
      />
    ) : null;
  return (
    <section className="bp-stage-doc" data-bp-stage-doc={stage.key} aria-labelledby={headingId}>
      <header className="bp-stage-doc-head">
        {stageId ? <span className="bp-stage-doc-number">{stage.position}</span> : null}
        <h2 id={headingId}>{stage.name}</h2>
        {stage.address && (
          <button type="button" className="bp-stage-doc-address" data-bp-action="copy-address" title="Copy the stage address" onClick={() => void address.copy(stage.address)}>
            <code>{stage.address}</code>
            <span aria-live="polite">{address.isCopied ? 'Copied' : <Icon name="page" size={12} />}</span>
          </button>
        )}
      </header>
      {stageId && <StageStatus stage={stage} />}
      {text('summary')}
      {text('notes')}
      <h3 className="bp-stage-doc-label">Scope</h3>
      <StageScope stage={stage} navigation={navigation} />
      {stageId && <StageDocActions conceptId={conceptId} stageId={stageId} navigation={navigation} />}
    </section>
  );
};
