import type { ListCardConfig } from '@core/views';
import { nodeItems } from '../model/build-graph-nodes';
import { originProps } from '../model/graph-classes';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { itemLabel, itemScope, nodeScope, renderText } from '../model/node-text';

type ListCardBodyProps = { env: GraphEnv; node: GraphNode; card: ListCardConfig };

const NOTE_CARD = 'note';

export const ListCardBody = ({ env, node, card }: ListCardBodyProps) => {
  const scope = nodeScope(env.bundle, node);
  const items = nodeItems(env.engine, env.switchState, node, card.items);
  const subtitle = card.type !== NOTE_CARD && card.subtitle ? renderText(env.bundle, scope, card.subtitle) : null;
  return (
    <>
      <header>
        <h2>{renderText(env.bundle, scope, card.title)}</h2>
        {subtitle != null ? <p>{subtitle}</p> : null}
      </header>
      <ol>
        {items.map((item, index) => (
          <li key={index} {...originProps(item, env.litSwitch)}>
            {itemLabel(env.bundle, itemScope(env.bundle, node, card.items, item.value), card.itemText)}
          </li>
        ))}
      </ol>
    </>
  );
};
