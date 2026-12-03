import type { SwitchEngine, SwitchState } from '@core/switches';
import type { TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeSource } from './build-tree-nodes';

export const readTreeSources = (engine: SwitchEngine, switchState: SwitchState, config: TreeViewConfig): TreeSource[] =>
  config.kinds.flatMap(({ kind }) => engine.effective(switchState, kind));
