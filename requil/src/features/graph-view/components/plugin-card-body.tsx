import { useRenderer } from '@entities/project';
import type { PluginCardConfig } from '@core/views';
import type { GraphEnv, GraphNode } from '../model/graph-model.types';

type PluginCardBodyProps = { env: GraphEnv; node: GraphNode; card: PluginCardConfig };

export const PluginCardBody = ({ env, node, card }: PluginCardBodyProps) => {
  const Renderer = useRenderer(card.renderer);
  const { engine, switchState } = env;
  if (!Renderer) {
    return (
      <header>
        <h2>{node.id}</h2>
        <p>No renderer “{card.renderer}” in the project plugins.</p>
      </header>
    );
  }
  return (
    <Renderer
      value={node.data}
      entity={node.entity}
      bundle={env.bundle}
      isOn={(item) => engine.isOn(switchState, item)}
      options={card.options}
    />
  );
};
