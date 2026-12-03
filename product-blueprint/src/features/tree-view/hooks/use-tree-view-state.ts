import { useMemo } from 'react';
import { useProjectActions, useViewState } from '@entities/project';
import { isTreeCardMode, type TreeCardMode, type TreeViewConfig } from '@core/views/tree-view.schema';

export type TreeViewState = {
  focus: string;
  cardMode: TreeCardMode;
  showThumbs: boolean;
  indexOpen: boolean;
};

export type UseTreeViewStateResult = TreeViewState & {
  update: (patch: Partial<TreeViewState>) => void;
};

const readFlag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

export const useTreeViewState = (viewId: string, config: TreeViewConfig): UseTreeViewStateResult => {
  const saved = useViewState(viewId);
  const { setViewState } = useProjectActions();
  return useMemo(
    () => ({
      focus: typeof saved.focus === 'string' ? saved.focus : '',
      cardMode: isTreeCardMode(saved.cardMode) ? saved.cardMode : config.defaults.cardMode,
      showThumbs: readFlag(saved.showThumbs, config.defaults.showThumbs),
      indexOpen: readFlag(saved.indexOpen, config.defaults.indexOpen),
      update: (patch: Partial<TreeViewState>) => setViewState(viewId, patch),
    }),
    [saved, config, setViewState, viewId],
  );
};
