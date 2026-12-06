import { useMemo } from 'react';
import { useBundle, useLitFeatures, usePositions, useStageHighlight, useSwitchEngine, useSwitchState } from '@entities/project';
import { resolveConceptColors } from '@features/concepts';
import type { GraphViewConfig } from '@core/views';
import { buildEdgeSpecs } from '../model/build-edge-specs';
import { buildGraphNodes } from '../model/build-graph-nodes';
import { graphStageMembers } from '../model/graph-stage-members';
import { buildRefEdgeSpecs, type RefOverrides } from '../model/ref-edges';
import type { EdgeSpec, GraphEnv, GraphNode } from '../model/graph-model.types';

type UseGraphModelResult = { env: GraphEnv | null; nodes: GraphNode[]; specs: EdgeSpec[] };

const NO_OVERRIDES: RefOverrides = {};

export const useGraphModel = (viewId: string, config: GraphViewConfig, overrides: RefOverrides = NO_OVERRIDES): UseGraphModelResult => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const positions = usePositions(viewId);
  const features = useLitFeatures();
  const highlight = useStageHighlight();

  const model = useMemo(() => {
    if (!bundle || !engine) return { nodes: [], specs: [] };
    const nodes = buildGraphNodes({ config, engine, switchState, positions });
    const specs = buildEdgeSpecs({ config, bundle, engine, switchState, nodes });
    return { nodes, specs: config.refEdges ? [...specs, ...buildRefEdgeSpecs(bundle, nodes, overrides)] : specs };
  }, [bundle, engine, switchState, positions, config, overrides]);

  const members = useMemo(() => {
    if (!bundle || !highlight) return null;
    const colors = resolveConceptColors(bundle.concepts);
    return graphStageMembers(bundle, model.nodes, highlight, (conceptId) => colors.get(conceptId) ?? '');
  }, [bundle, highlight, model.nodes]);

  const env = useMemo(
    () => (bundle && engine ? { bundle, engine, switchState, lit: { features, members } } : null),
    [bundle, engine, switchState, features, members],
  );

  return { env, ...model };
};
