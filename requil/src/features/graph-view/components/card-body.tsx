import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { HtmlCardBody } from './html-card-body';
import { ListCardBody } from './list-card-body';
import { PluginCardBody } from './plugin-card-body';
import { RecordCardBody } from './record-card-body';

type CardBodyProps = { env: GraphEnv; node: GraphNode };

export const CardBody = ({ env, node }: CardBodyProps) => {
  const { card } = node.config;
  if (card.type === 'record') return <RecordCardBody env={env} node={node} card={card} />;
  if (card.type === 'plugin') return <PluginCardBody env={env} node={node} card={card} />;
  if (card.type === 'html') return <HtmlCardBody env={env} node={node} card={card} />;
  return <ListCardBody env={env} node={node} card={card} />;
};
