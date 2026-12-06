import { Children, useState, type ReactNode } from 'react';
import type { StageDocSection } from '../model/build-stages-doc';
import type { StageNavigation } from '../hooks/use-stage-navigation';

type StageScopeProps = { stage: StageDocSection; navigation: StageNavigation };

type ScopeGroupProps = { title: string; count: number; children: ReactNode };

const SHORT_LIST = 8;

const ScopeGroup = ({ title, count, children }: ScopeGroupProps) => {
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
          {isOpen ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </div>
  );
};

const stepsText = (steps: number, built: number) => `${steps} ${steps === 1 ? 'step' : 'steps'} · ${built} built`;

export const StageScope = ({ stage, navigation }: StageScopeProps) => {
  const isEmpty = !stage.areas.length && !stage.switches.length && !stage.starting.length && !stage.ending.length && !stage.related.length;
  if (isEmpty) return <p className="bp-stage-doc-empty">Nothing is planned into this stage yet. Plan an area from the row menu of a tree, or assign features with Plan stages.</p>;
  return (
    <div className="bp-stage-doc-scope">
      <ScopeGroup title="Planned areas" count={stage.areas.length}>
        {stage.areas.map((area) => (
          <li key={`${area.kind}/${area.id}`}>
            <button type="button" data-bp-area={area.id} disabled={!area.viewId} title={area.viewId ? 'Open in the tree, focused on this area' : undefined} onClick={() => navigation.openArea(area)}>
              <span>{area.label}</span>
              <small>{stepsText(area.steps, area.built)}</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title="Switches" count={stage.switches.length}>
        {stage.switches.map((item) => (
          <li key={item.id}>
            <button type="button" data-bp-switch={item.id} title="Show in the map panel" onClick={() => navigation.revealStage(stage.id)}>
              <span>{item.name}</span>
              <small>{item.id}</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title="Temporary areas" count={stage.starting.length + stage.ending.length}>
        {stage.starting.map((item) => (
          <li key={`start:${item.kind}/${item.id}`}>
            <button type="button" data-bp-temporary="start" onClick={() => navigation.openEntity(item.kind, item.id)}>
              <span>{item.label}</span>
              <small>{item.endName ? `built as a stop gap, leaves in ${item.endName}` : 'built as a stop gap, end not decided'}</small>
            </button>
          </li>
        ))}
        {stage.ending.map((item) => (
          <li key={`end:${item.kind}/${item.id}`}>
            <button type="button" data-bp-temporary="end" onClick={() => navigation.openEntity(item.kind, item.id)}>
              <span>{item.label}</span>
              <small>removed in this stage</small>
            </button>
          </li>
        ))}
      </ScopeGroup>
      <ScopeGroup title="Related documents" count={stage.related.length}>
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
