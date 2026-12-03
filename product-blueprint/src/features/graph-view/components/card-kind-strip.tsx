import type { GraphEnv, GraphNode } from '../model/graph-model.types';
import { nodeScope, renderText } from '../model/node-text';

type CardKindStripProps = { env: GraphEnv; node: GraphNode };

export const CardKindStrip = ({ env, node }: CardKindStripProps) => {
  const { label, meta } = node.config;
  const metaText = meta ? renderText(env.bundle, nodeScope(env.bundle, node), meta) : '';
  if (!label && !metaText) return null;
  return (
    <div className="bp-card-kind">
      {label ? <b>{label}</b> : null}
      {metaText ? <span>{metaText}</span> : null}
    </div>
  );
};
