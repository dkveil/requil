import type { CSSProperties } from 'react';
import { useShellUi } from '@entities/project';
import { Icon } from '@shared/components';
import { useTreeViewContext } from './tree-view-context';

export const PlanLegend = () => {
  const { model, marks } = useTreeViewContext();
  const { conceptStages, conceptsOff } = useShellUi();
  const { labels } = model.config;
  return (
    <>
      <h3>{labels.plansLegend}</h3>
      <div className="bp-plan-legend">
        {model.planCounts.map((concept) => {
          const chosen = concept.stages.findIndex((stage) => !!stage.stageId && stage.stageId === conceptStages[concept.conceptId]);
          return (
            <section
              key={concept.conceptId}
              data-bp-plan-concept={concept.conceptId}
              data-bp-off={conceptsOff.includes(concept.conceptId) || undefined}
              style={{ '--bp-mark': marks.colorOf(concept.conceptId) } as CSSProperties}
            >
              <b>{concept.name}</b>
              <ol>
                {concept.stages.map((stage, position) => {
                  const isBuilt = stage.nodes > 0 && stage.built === stage.nodes;
                  return (
                    <li
                      key={stage.stageId ?? ''}
                      data-bp-stage={stage.stageId ?? ''}
                      data-bp-built={isBuilt || undefined}
                      data-bp-current={position === chosen || undefined}
                      data-bp-later={(chosen >= 0 && (position > chosen || !stage.stageId)) || undefined}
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
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
      </div>
    </>
  );
};
