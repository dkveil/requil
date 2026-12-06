import type { CSSProperties } from 'react';
import { stagePartAddress } from '@core/concepts';
import { useShellUi } from '@entities/project';
import { AddStagesTab, StageLightButton, useMapLabels } from '@features/concepts';
import { Icon } from '@shared/components';
import { legendPlans } from '../model/legend-plans';
import { LegendStageMenu } from './legend-stage-menu';
import { useTreeViewContext } from './tree-view-context';

export const PlanLegend = () => {
  const { model, marks, dialogs } = useTreeViewContext();
  const { conceptStages, conceptsOff, litStages } = useShellUi();
  const mapLabels = useMapLabels();
  const { labels } = model.config;
  return (
    <>
      <h3>{labels.plansLegend}</h3>
      <div className="bp-plan-legend">
        {legendPlans(model.bundle.concepts, model.planCounts).map((concept) => {
          const chosen = concept.stages.findIndex((stage) => !!stage.stageId && stage.stageId === conceptStages[concept.conceptId]);
          return (
            <section
              key={concept.conceptId}
              data-bp-plan-concept={concept.conceptId}
              data-bp-off={conceptsOff.includes(concept.conceptId) || undefined}
              style={{ '--bp-mark': marks.colorOf(concept.conceptId) } as CSSProperties}
            >
              <b>{concept.name}</b>
              {!!concept.stages.length && (
                <ol>
                  {concept.stages.map((stage, position) => {
                    const isBuilt = stage.nodes > 0 && stage.built === stage.nodes;
                    const address = stagePartAddress(concept.conceptId, stage.stageId);
                    return (
                      <li
                        key={stage.stageId ?? ''}
                        data-bp-stage={stage.stageId ?? ''}
                        data-bp-built={isBuilt || undefined}
                        data-bp-current={position === chosen || undefined}
                        data-bp-later={(chosen >= 0 && (position > chosen || !stage.stageId)) || undefined}
                        data-bp-lit={litStages.includes(address) || undefined}
                      >
                        <span>{stage.stageId ? stage.name : labels.noStage}</span>
                        <small title={`${stage.built} ${labels.built.toLowerCase()} / ${stage.nodes}`}>
                          {stage.built}/{stage.nodes}
                        </small>
                        {isBuilt && (
                          <span className="bp-built-mark" role="img" aria-label={labels.built} title={labels.built}>
                            <Icon name="check" size={11} />
                          </span>
                        )}
                        <StageLightButton address={address} name={stage.stageId ? stage.name : labels.noStage} label={mapLabels.highlight} className="bp-plan-stage-light" />
                        {stage.stageId && <LegendStageMenu conceptId={concept.conceptId} stageId={stage.stageId} stageName={stage.name} />}
                      </li>
                    );
                  })}
                </ol>
              )}
              {concept.needsHint && <p className="bp-plan-hint">{labels.planHint}</p>}
              <div className="bp-plan-action bp-plan-edit">
                <button type="button" data-bp-action="plan-stages" aria-label={`${labels.planStages} ${concept.name}`} onClick={() => dialogs.openStages(concept.conceptId)}>
                  {labels.planStages}
                </button>
              </div>
            </section>
          );
        })}
        <div className="bp-plan-action bp-plan-edit bp-plan-tab">
          <AddStagesTab label={labels.addStagesTab} />
        </div>
      </div>
    </>
  );
};
