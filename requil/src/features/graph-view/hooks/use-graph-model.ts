import { useMemo } from 'react';
import { useBundle, useHoveredSwitch, usePositions, useSwitchEngine, useSwitchState } from '@entities/project';
import type { GraphViewConfig } from '@core/views';
import { buildEdgeSpecs } from '../model/build-edge-specs';
import { buildGraphNodes } from '../model/build-graph-nodes';
import type { EdgeSpec, GraphEnv, GraphNode } from '../model/graph-model.types';

type UseGraphModelResult = { env: GraphEnv | null; nodes: GraphNode[]; specs: EdgeSpec[] };

export const useGraphModel = (viewId: string, config: GraphViewConfig): UseGraphModelResult => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const positions = usePositions(viewId);
  const litSwitch = useHoveredSwitch();

  const model = useMemo(() => {
    if (!bundle || !engine) return { nodes: [], specs: [] };
    const nodes = buildGraphNodes({ config, engine, switchState, positions });
    return { nodes, specs: buildEdgeSpecs({ config, bundle, engine, switchState, nodes }) };
  }, [bundle, engine, switchState, positions, config]);

  const env = useMemo(
    () => (bundle && engine ? { bundle, engine, switchState, litSwitch } : null),
    [bundle, engine, switchState, litSwitch],
  );

  return { env, ...model };
};
