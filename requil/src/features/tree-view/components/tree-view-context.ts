import { createContext, useContext } from 'react';
import type { RendererComponent } from '@core/model';
import type { TreeChipLink } from '@core/views/tree-view.schema';
import type { PlanMarks } from '../hooks/use-plan-marks';
import type { TreeDialogs } from '../hooks/use-tree-dialogs';
import type { TreeActions } from '../hooks/use-tree-view';
import type { Spotlight } from '../model/spotlight';
import type { TreeModel } from '../model/tree-model';

export type ChipTrigger = 'press' | 'click';

export type TreeViewContextValue = {
  viewId: string;
  model: TreeModel;
  actions: TreeActions;
  screenRenderer: RendererComponent | null;
  spot: Spotlight;
  exits: ReadonlySet<string>;
  marks: PlanMarks;
  dialogs: TreeDialogs;
  openLink: (link: TreeChipLink, id: string) => void;
};

export const TreeViewContext = createContext<TreeViewContextValue | null>(null);

export const useTreeViewContext = (): TreeViewContextValue => {
  const value = useContext(TreeViewContext);
  if (!value) throw new Error('useTreeViewContext: component must be inside a tree view');
  return value;
};
