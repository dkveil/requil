import { useMemo } from 'react';
import { useProjectActions, useRenderer } from '@entities/project';
import { useHasConcepts } from '@features/concepts';
import type { TreeChipLink, TreeViewConfig } from '@core/views/tree-view.schema';
import { Canvas } from '@shared/components';
import { useHoverHighlight } from '../hooks/use-hover-highlight';
import { useTreeView } from '../hooks/use-tree-view';
import type { TreeNode } from '../model/build-tree-nodes';
import type { TreeModel } from '../model/tree-model';
import { CompactDiagram } from './compact-diagram';
import { FlowIndex } from './flow-index';
import { FlowLegend } from './flow-legend';
import { FullTree } from './full-tree';
import { NodeDetail } from './node-detail';
import { TreeViewContext, type TreeViewContextValue } from './tree-view-context';

type TreeViewCanvasProps = { viewId: string; config: TreeViewConfig };

const headingFor = (model: TreeModel, focus: string) => (root: TreeNode) =>
  focus ? model.renderText(model.config.labels.focusHeading, model.nodeScope(root)) : model.heading(root);

export const TreeViewCanvas = ({ viewId, config }: TreeViewCanvasProps) => {
  const tree = useTreeView(viewId, config);
  useHoverHighlight(tree.layerRef);
  const { navigate } = useProjectActions();
  const hasConcepts = useHasConcepts();
  const screenRenderer = useRenderer(config.screen?.renderer ?? '');
  const { model, state, isFull, actions, roots, entries, spot } = tree;
  const context = useMemo<TreeViewContextValue | null>(
    () =>
      model
        ? { model, actions, screenRenderer, spot, openLink: (link: TreeChipLink, id: string) => navigate({ view: link.view, kind: link.kind, id }) }
        : null,
    [model, actions, screenRenderer, spot, navigate],
  );
  if (!model || !context) return null;
  const headingOf = headingFor(model, state.focus);
  const hasLegendIsland = hasConcepts || !state.isReference;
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
            <FlowIndex state={state} isFull={isFull} hasLegend={!hasLegendIsland} />
            {hasLegendIsland && <FlowLegend isOpen={state.legendOpen} reservesSpace={!state.isReference} />}
            <NodeDetail entry={tree.detailEntry} />
          </>
        }
      >
        <div id="bp-flows-layer" ref={tree.layerRef}>
          {isFull ? (
            <FullTree treeRef={tree.treeRef} roots={roots} entries={entries} layout={tree.fullLayout} headingOf={headingOf} />
          ) : (
            <CompactDiagram roots={roots} entries={entries} selected={tree.selected} showThumbs={state.showThumbs} headingOf={headingOf} />
          )}
        </div>
      </Canvas>
    </TreeViewContext>
  );
};
