import { stagePartAddress } from '@core/concepts';
import type { StagesLabels } from '@core/views';
import { useLitStages } from '@entities/project';
import { StageLightButton, useMapLabels } from '@features/concepts';
import { Icon } from '@shared/components';
import { useCopyText } from '@features/shortcuts';
import type { StageEdit, StageTextField } from '../hooks/use-stage-edit';
import type { StageNavigation } from '../hooks/use-stage-navigation';
import type { StageDocSection } from '../model/build-stages-doc';
import { StageDocActions } from './stage-doc-actions';
import { StageScope } from './stage-scope';
import { StageStatus } from './stage-status';
import { StageText } from './stage-text';

type StageDocProps = { conceptId: string; stage: StageDocSection; labels: StagesLabels; edit: StageEdit; navigation: StageNavigation };

const textLabels = (labels: StagesLabels): Record<StageTextField, { label: string; add: string }> => ({
  summary: { label: labels.summary, add: labels.addSummary },
  notes: { label: labels.notes, add: labels.addNotes },
});

export const StageDoc = ({ conceptId, stage, labels, edit, navigation }: StageDocProps) => {
  const address = useCopyText();
  const headingId = `bp-stage-doc-${conceptId}-${stage.key}`;
  const stageId = stage.id;
  const partAddress = stagePartAddress(conceptId, stageId);
  const isLit = useLitStages().includes(partAddress);
  const { highlight } = useMapLabels();
  const texts = textLabels(labels);
  const text = (field: StageTextField) =>
    stageId ? (
      <StageText
        field={field}
        value={stage[field]}
        label={texts[field].label}
        addLabel={texts[field].add}
        labels={labels}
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
    <section className="bp-stage-doc" data-bp-stage-doc={stage.key} data-bp-lit={isLit || undefined} aria-labelledby={headingId}>
      <header className="bp-stage-doc-head">
        {stageId ? <span className="bp-stage-doc-number">{stage.position}</span> : null}
        <h2 id={headingId}>{stage.name}</h2>
        {stage.address && (
          <button type="button" className="bp-stage-doc-address" data-bp-action="copy-address" title={labels.copyAddress} onClick={() => void address.copy(stage.address)}>
            <code>{stage.address}</code>
            <span aria-live="polite">{address.isCopied ? labels.copied : <Icon name="page" size={12} />}</span>
          </button>
        )}
      </header>
      {stageId && <StageStatus stage={stage} labels={labels} />}
      {text('summary')}
      {text('notes')}
      <h3 className="bp-stage-doc-label">{labels.scope}</h3>
      <StageScope stage={stage} labels={labels} navigation={navigation} />
      {stageId ? (
        <StageDocActions conceptId={conceptId} stageId={stageId} labels={labels} navigation={navigation}>
          <StageLightButton address={partAddress} name={stage.name} label={highlight} showsText />
        </StageDocActions>
      ) : (
        <div className="bp-stage-doc-actions">
          <StageLightButton address={partAddress} name={stage.name} label={highlight} showsText />
        </div>
      )}
    </section>
  );
};
