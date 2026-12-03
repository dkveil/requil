import type { SwitchesPanelHandlers } from '@features/switches';
import type { ConceptSectionView } from '../model/build-concepts-view';
import { StagePart } from './stage-part';
import { StageShowSelect } from './stage-show-select';

type ConceptStagesBodyProps = {
  id: string;
  concept: ConceptSectionView;
  detailsText: string;
  handlersFor: (scope: string) => SwitchesPanelHandlers;
  openStageMenu: string | null;
  onShowStage: (stageId: string) => void;
  onToggleStageMenu: (stageId: string, trigger: HTMLElement) => void;
};

export const ConceptStagesBody = ({ id, concept, detailsText, handlersFor, openStageMenu, onShowStage, onToggleStageMenu }: ConceptStagesBodyProps) => (
  <div id={id} className="bp-concept-body bp-concept-staged">
    <StageShowSelect conceptName={concept.name} stages={concept.stages} shownStage={concept.shownStage} onChange={onShowStage} />
    {concept.stages.map((stage) => (
      <StagePart
        key={stage.scope}
        stage={stage}
        detailsText={detailsText}
        handlers={handlersFor(stage.scope)}
        isMenuOpen={!!stage.id && openStageMenu === stage.id}
        onToggleMenu={(trigger) => (stage.id ? onToggleStageMenu(stage.id, trigger) : null)}
      />
    ))}
  </div>
);
