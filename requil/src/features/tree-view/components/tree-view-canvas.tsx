import { useMemo } from 'react';
import { useProjectActions, useRenderer } from '@entities/project';
import type { TreeChipLink, TreeViewConfig } from '@core/views/tree-view.schema';
import { Canvas } from '@shared/components';
import { useHoverHighlight } from '../hooks/use-hover-highlight';
import { useLinkHover } from '../hooks/use-link-hover';
import { useTreeDialogs } from '../hooks/use-tree-dialogs';
import { useTreeView } from '../hooks/use-tree-view';
import { CompactDiagram } from './compact-diagram';
import { FlowIndex } from './flow-index';
import { FlowLegend } from './flow-legend';
import { FullTree } from './full-tree';
import { NodeDetail } from './node-detail';
import { TreeDialogs } from './tree-dialogs';
import { TreeViewContext, type TreeViewContextValue } from './tree-view-context';
import '../flow-links.css';
import '../flow-plans.css';
import '../flow-temporary.css';

type TreeViewCanvasProps = { viewId: string; config: TreeViewConfig };

export const TreeViewCanvas = ({ viewId, config }: TreeViewCanvasProps) => {
  const tree = useTreeView(viewId, config);
  useHoverHighlight(tree.layerRef);
  useLinkHover(tree.layerRef, !!tree.model?.graph);
  const { navigate } = useProjectActions();
  const screenRenderer = useRenderer(config.screen?.renderer ?? '');
  const dialogs = useTreeDialogs();
  const { model, state, isFull, actions, roots, entries, spot, exits, marks } = tree;
  const context = useMemo<TreeViewContextValue | null>(
    () =>
      model
        ? { viewId, model, actions, screenRenderer, spot, exits, marks, dialogs, openLink: (link: TreeChipLink, id: string) => navigate({ view: link.view, kind: link.kind, id }) }
        : null,
    [viewId, model, actions, screenRenderer, spot, exits, marks, dialogs, navigate],
  );
  if (!model || !context) return null;
  return (
    <TreeViewContext value={context}>
      <Canvas
        ref={tree.canvasRef}
        viewKey={viewId}
        home={config.home}
        fit={tree.fit}
        onPress={actions.handlePress}
        overlay={
          <>
            <FlowIndex state={state} isFull={isFull} bounds={tree.bounds} />
            <FlowLegend isOpen={state.legendOpen} />
            <NodeDetail entry={tree.detailEntry} />
            <TreeDialogs />
          </>
        }
      >
        <div id="bp-flows-layer" ref={tree.layerRef}>
          {isFull ? (
            <FullTree treeRef={tree.treeRef} roots={roots} entries={entries} layout={tree.fullLayout} />
          ) : (
            <CompactDiagram roots={roots} entries={entries} selected={tree.selected} showThumbs={state.showThumbs} />
          )}
        </div>
      </Canvas>
    </TreeViewContext>
  );
};
