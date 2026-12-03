import type { RecordCardConfig } from '@core/views';
import { nodeItems } from '../model/build-graph-nodes';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { nodeScope, renderText } from '../model/node-text';
import { RecordFooter } from './record-footer';
import { RecordRow } from './record-row';

type RecordCardBodyProps = { env: GraphEnv; node: GraphNode; card: RecordCardConfig };

export const RecordCardBody = ({ env, node, card }: RecordCardBodyProps) => {
  const scope = nodeScope(env.bundle, node);
  const rows = nodeItems(env.engine, env.switchState, node, card.rows.list);
  return (
    <>
      <header>
        <h2>{renderText(env.bundle, scope, card.title)}</h2>
        {card.subtitle ? <p>{renderText(env.bundle, scope, card.subtitle)}</p> : null}
      </header>
      <ul>
        {rows.map((item, index) => (
          <RecordRow key={index} env={env} node={node} rows={card.rows} item={item} />
        ))}
      </ul>
      {card.footer ? <RecordFooter env={env} node={node} footer={card.footer} /> : null}
    </>
  );
};
