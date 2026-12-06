import type { ViewDef } from '@core/model';
import { Canvas } from '@shared/components';
import type { GraphViewConfig } from '@core/views';
import { useGraphBoard } from '../hooks/use-graph-board';
import { boardPrompt } from '../model/board-prompt';
import { AddCardButton } from './add-card-button';
import { AutoLayoutButton } from './auto-layout-button';
import { BoardEmptyState } from './board-empty-state';
import { BoardNotice } from './board-notice';
import { BoardOverlays } from './board-overlays';
import { CardTemplateStyles } from './card-template-styles';
import { GraphCard } from './graph-card';
import { GraphEdges } from './graph-edges';
import '../graph-board.css';

type GraphBoardProps = { view: ViewDef; config: GraphViewConfig };

const LINK_HANDLE_LABEL = 'Drag to another card to link';

export const GraphBoard = ({ view, config }: GraphBoardProps) => {
  const board = useGraphBoard(view.id, config);
  const { canvas, layer, env, nodes, edges, dragged, startDrag, arrange, editing, linkDrag } = board;
  const canAdd = editing.isEditable && editing.kinds.length > 0;
  const toolbar = (
    <>
      {config.autoLayout && <AutoLayoutButton settings={config.autoLayout} onArrange={arrange} />}
      {canAdd && <AddCardButton label={config.labels.addCard} onAdd={editing.createAtCenter} />}
    </>
  );
  const overlay = (
    <>
      {board.isEmpty && env && (
        <BoardEmptyState labels={config.labels} prompt={boardPrompt(env.bundle, view, editing.kinds.length ? editing.kinds : config.nodes.map((node) => node.kind))} canAdd={canAdd} onAdd={editing.createAtCenter} />
      )}
      {editing.notice && <BoardNotice message={editing.notice} onDismiss={editing.dismissNotice} />}
      <BoardOverlays config={config} editing={editing} />
    </>
  );
  return (
    <Canvas
      ref={canvas}
      viewKey={view.id}
      home={config.home}
      toolbar={toolbar}
      overlay={overlay}
      onPress={editing.handlePress}
      onDoubleClick={editing.isEditable ? editing.handleDoubleClick : undefined}
    >
      <CardTemplateStyles config={config} />
      <div id="bp-model-layer" data-linking={linkDrag ? '' : undefined}>
        <GraphEdges edges={edges} radius={config.edge.dotRadius} lit={env?.lit} selectedRef={editing.selectedEdge} linkDrag={linkDrag} />
        <div id="bp-tables" ref={layer}>
          {env
            ? nodes.map((node) => {
                const isDragged = dragged?.domId === node.domId;
                const canLinkFrom = editing.canLink && !board.readOnly.has(node.domId);
                return (
                  <GraphCard
                    key={`${node.kind}/${node.id}`}
                    env={env}
                    node={node}
                    position={(isDragged && dragged.position) || node.position}
                    isDragging={isDragged}
                    isLinkTarget={linkDrag?.targetId === node.domId}
                    linkLabel={canLinkFrom ? LINK_HANDLE_LABEL : null}
                    onDragStart={startDrag}
                    onLinkStart={canLinkFrom ? board.startLink : undefined}
                    onContextMenu={editing.isEditable ? editing.openCardMenu : undefined}
                  />
                );
              })
            : null}
        </div>
      </div>
    </Canvas>
  );
};
