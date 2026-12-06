import type { MapPanelLabels } from '@core/views';
import type { SwitchesPanelHandlers } from '@features/switches';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { StagePart } from './stage-part';
import { StageShowSelect } from './stage-show-select';

type ConceptStagesBodyProps = {
  id: string;
  concept: ConceptSectionView;
  labels: MapPanelLabels;
  detailsText: string;
  handlersFor: (scope: string) => SwitchesPanelHandlers;
  openStageMenu: string | null;
  onShowStage: (stageId: string) => void;
  onToggleStageMenu: (stageId: string, trigger: HTMLElement) => void;
  onSetStageFolded: (scope: string, isFolded: boolean) => void;
};

export const ConceptStagesBody = ({ id, concept, labels, detailsText, handlersFor, openStageMenu, onShowStage, onToggleStageMenu, onSetStageFolded }: ConceptStagesBodyProps) => {
  const shownPosition = concept.stages.find((stage) => !!stage.id && stage.id === concept.shownStage)?.position ?? 0;
  return (
    <div id={id} className="bp-concept-body bp-concept-staged">
      <StageShowSelect conceptName={concept.name} stages={concept.stages} shownStage={concept.shownStage} labels={labels} onChange={onShowStage} />
      {concept.stages.map((stage) => (
        <StagePart
          key={stage.scope}
          stage={stage}
          shownPosition={shownPosition}
          labels={labels}
          detailsText={detailsText}
          handlers={handlersFor(stage.scope)}
          isMenuOpen={!!stage.id && openStageMenu === stage.id}
          onToggleMenu={(trigger) => (stage.id ? onToggleStageMenu(stage.id, trigger) : null)}
          onSetFolded={(isFolded) => onSetStageFolded(stage.scope, isFolded)}
        />
      ))}
    </div>
  );
};
