import { Children, useState, type ReactNode } from 'react';
import { fillLabel, type StagesLabels } from '@core/views';
import type { StageDocSection } from '../model/build-stages-doc';
import type { StageNavigation } from '../hooks/use-stage-navigation';

type StageScopeProps = { stage: StageDocSection; labels: StagesLabels; navigation: StageNavigation };

type ScopeGroupProps = { title: string; count: number; labels: StagesLabels; children: ReactNode };

const SHORT_LIST = 8;

const ScopeGroup = ({ title, count, labels, children }: ScopeGroupProps) => {
  const [isOpen, setIsOpen] = useState(false);
  if (!count) return null;
  const items = Children.toArray(children);
  const isLong = items.length > SHORT_LIST + 2;
  return (
    <div className="bp-stage-doc-group">
      <h4>
        {title} <small>{count}</small>
      </h4>
      <ul>{isLong && !isOpen ? items.slice(0, SHORT_LIST) : items}</ul>
      {isLong && (
        <button type="button" className="bp-stage-doc-more" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? labels.showFewer : fillLabel(labels.showAll, { count: items.length })}
        </button>
      )}
    </div>
  );
};

const stepsText = (labels: StagesLabels, steps: number, built: number) => fillLabel(steps === 1 ? labels.stepsOne : labels.stepsMany, { count: steps, built });

export const StageScope = ({ stage, labels, navigation }: StageScopeProps) => {
  const isEmpty = !stage.areas.length && !stage.switches.length && !stage.starting.length && !stage.ending.length && !stage.related.length;
  if (isEmpty) return <p className="bp-stage-doc-empty">{labels.nothingPlanned}</p>;
  return (
    <div className="bp-stage-doc-scope">
      <ScopeGroup title={labels.plannedAreas} count={stage.areas.length} labels={labels}>
        {stage.areas.map((area) => (
          <li key={`${area.kind}/${area.id}`}>
            <button type="button" data-bp-area={area.id} disabled={!area.viewId} title={area.viewId ? labels.openArea : undefined} onClick={() => navigation.openArea(area)}>
              <span>{area.label}</span>
              <small>{stepsText(labels, area.steps, area.built)}</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title={labels.switches} count={stage.switches.length} labels={labels}>
        {stage.switches.map((item) => (
          <li key={item.id}>
            <button type="button" data-bp-switch={item.id} title={labels.showInPanel} onClick={() => navigation.revealStage(stage.id)}>
              <span>{item.name}</span>
              <small>{item.id}</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title={labels.temporaryAreas} count={stage.starting.length + stage.ending.length} labels={labels}>
        {stage.starting.map((item) => (
          <li key={`start:${item.kind}/${item.id}`}>
            <button type="button" data-bp-temporary="start" onClick={() => navigation.openEntity(item.kind, item.id)}>
              <span>{item.label}</span>
              <small>{item.endName ? fillLabel(labels.stopGapUntil, { stage: item.endName }) : labels.stopGapOpen}</small>
            </button>
          </li>
        ))}
        {stage.ending.map((item) => (
          <li key={`end:${item.kind}/${item.id}`}>
            <button type="button" data-bp-temporary="end" onClick={() => navigation.openEntity(item.kind, item.id)}>
              <span>{item.label}</span>
              <small>{labels.removedHere}</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title={labels.relatedDocuments} count={stage.related.length} labels={labels}>
        {stage.related.map((item) => {
          const [kind = '', id = ''] = item.address.split('/');
          return (
            <li key={item.address}>
              <button type="button" data-bp-related={item.address} onClick={() => navigation.openEntity(kind, id)}>
                <span>{item.summary || item.address}</span>
                <small>{item.address}</small>
              </button>
            </li>
          );
        })}
      </ScopeGroup>
    </div>
  );
};
