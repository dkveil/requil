import type { ViewDef } from '@core/model';
import { Canvas } from '@shared/components';
import type { GraphViewConfig } from '@core/views';
import { useGraphBoard } from '../hooks/use-graph-board';
import { AutoLayoutButton } from './auto-layout-button';
import { CardTemplateStyles } from './card-template-styles';
import { GraphCard } from './graph-card';
import { GraphEdges } from './graph-edges';

type GraphBoardProps = { view: ViewDef; config: GraphViewConfig };

export const GraphBoard = ({ view, config }: GraphBoardProps) => {
  const { canvas, layer, env, nodes, edges, dragged, startDrag, arrange } = useGraphBoard(view.id, config);
  const toolbar = config.autoLayout ? <AutoLayoutButton settings={config.autoLayout} onArrange={arrange} /> : null;
  return (
    <Canvas ref={canvas} viewKey={view.id} home={config.home} toolbar={toolbar}>
      <CardTemplateStyles config={config} />
      <div id="bp-model-layer">
        <GraphEdges edges={edges} radius={config.edge.dotRadius} />
        <div id="bp-tables" ref={layer}>
          {env
            ? nodes.map((node) => {
                const isDragged = dragged?.domId === node.domId;
                return (
                  <GraphCard
                    key={`${node.kind}/${node.id}`}
                    env={env}
                    node={node}
                    position={(isDragged && dragged.position) || node.position}
                    isDragging={isDragged}
                    onDragStart={startDrag}
                  />
                );
              })
            : null}
        </div>
      </div>
    </Canvas>
  );
};
