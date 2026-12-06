import { useBundle, useProjectActions } from '@entities/project';
import { NameDialog } from '@shared/components';
import type { ConceptOverlayApi } from '../hooks/use-concept-overlay';
import type { MapPanelLabels } from '@core/views';
import type { ConceptsView } from '../model/build-concepts-view';
import { ConceptMenu } from './concept-menu';
import { StageMenu } from './stage-menu';
import { StagePlanDialog } from './stage-plan-dialog';

type ConceptOverlaysProps = { view: ConceptsView; labels: MapPanelLabels; overlays: ConceptOverlayApi; onCreated: (conceptId: string) => void };

const CREATE_LABEL = 'Create concept';
const CREATE_PENDING_LABEL = 'Creating…';

const featuresLabel = (count: number) => `${count} ticked ${count === 1 ? 'feature' : 'features'}`;

export const ConceptOverlays = ({ view, labels, overlays, onCreated }: ConceptOverlaysProps) => {
  const { createConcept, updateConcept } = useProjectActions();
  const bundle = useBundle();
  const { overlay } = overlays;
  if (!overlay) return null;
  if (overlay.name === 'create') {
    const features = view.loose?.ticked ?? [];
    return (
      <NameDialog
        title="New concept"
        titleId="bp-new-concept-title"
        lead={`${featuresLabel(features.length)} from outside any concept ${features.length === 1 ? 'moves' : 'move'} into it.`}
        initialName=""
        submitLabel={CREATE_LABEL}
        pendingLabel={CREATE_PENDING_LABEL}
        onSubmit={(name) => createConcept({ name, features }).then(onCreated)}
        onClose={overlays.close}
      />
    );
  }
  const concept = view.blocks.flatMap((block) => block.concepts).find((candidate) => candidate.id === overlay.conceptId);
  if (!concept) return null;
  if (overlay.name === 'menu') {
    return (
      <ConceptMenu
        concept={concept}
        labels={labels}
        anchor={overlay.anchor}
        triggerRef={overlays.triggerRef}
        onSplit={() => overlays.startSplit(concept.id)}
        onPlan={() => overlays.startPlan(concept.id)}
        onRename={() => overlays.startRename(concept.id)}
        onStatus={(status) => overlays.handleStatus(concept.id, status)}
        onDelete={() => overlays.handleDelete(concept.id)}
        onClose={overlays.close}
        onReturnFocus={overlays.closeToTrigger}
      />
    );
  }
  if (overlay.name === 'stage-menu') {
    const stage = concept.stages.find((candidate) => candidate.id === overlay.stageId);
    if (!stage) return null;
    return (
      <StageMenu
        conceptId={concept.id}
        stage={stage}
        labels={labels}
        anchor={overlay.anchor}
        triggerRef={overlays.triggerRef}
        onClose={overlays.close}
        onReturnFocus={overlays.closeToTrigger}
      />
    );
  }
  if (overlay.name === 'plan') {
    const definition = bundle?.concepts.find((candidate) => candidate.id === concept.id);
    return definition ? <StagePlanDialog concept={definition} onClose={overlays.close} /> : null;
  }
  if (overlay.name === 'rename') {
    return (
      <NameDialog
        title="Rename concept"
        titleId="bp-rename-concept-title"
        initialName={concept.name}
        submitLabel="Rename"
        pendingLabel="Saving…"
        onSubmit={(name) => updateConcept(concept.id, { name })}
        onClose={overlays.close}
      />
    );
  }
  return (
    <NameDialog
      title="Split off ticked features"
      titleId="bp-split-concept-title"
      lead={`${featuresLabel(concept.ticked.length)} of “${concept.name}” ${concept.ticked.length === 1 ? 'moves' : 'move'} to the new concept.`}
      initialName=""
      submitLabel={CREATE_LABEL}
      pendingLabel={CREATE_PENDING_LABEL}
      onSubmit={(name) => createConcept({ name, features: concept.ticked, group: concept.group || undefined }).then(onCreated)}
      onClose={overlays.close}
    />
  );
};
