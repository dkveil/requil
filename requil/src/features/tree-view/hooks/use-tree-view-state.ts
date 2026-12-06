import { useMemo } from 'react';
import { useBundle, useProjectActions, useViewState } from '@entities/project';
import { defaultJoinPaths, isTreeCardMode, TREE_FALLBACK_CARD_MODE, type TreeCardMode, type TreeViewConfig } from '@core/views/tree-view.schema';

export type TreeViewState = {
  spotlight: string;
  hidden: string[];
  cardMode: TreeCardMode;
  showThumbs: boolean;
  indexOpen: boolean;
  legendOpen: boolean;
  joinPaths: boolean;
  wideFocus: boolean;
  planMarks: boolean;
  dimUnbuilt: boolean;
  onlyBuilt: boolean;
};

export type UseTreeViewStateResult = TreeViewState & {
  update: (patch: Partial<TreeViewState>) => void;
};

const NOTHING_HIDDEN: string[] = [];

const readFlag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

const readText = (value: unknown) => (typeof value === 'string' ? value : '');

const readIds = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : NOTHING_HIDDEN);

const readCardMode = (value: unknown, config: TreeViewConfig): TreeCardMode => {
  const mode = isTreeCardMode(value) ? value : config.defaults.cardMode;
  return mode === 'auto' ? TREE_FALLBACK_CARD_MODE : mode;
};

export const useTreeViewState = (viewId: string, config: TreeViewConfig): UseTreeViewStateResult => {
  const saved = useViewState(viewId);
  const { setViewState } = useProjectActions();
  const hasConcepts = !!useBundle()?.concepts.length;
  return useMemo(
    () => ({
      spotlight: readText(saved.spotlight),
      hidden: readIds(saved.hidden),
      cardMode: readCardMode(saved.cardMode, config),
      showThumbs: readFlag(saved.showThumbs, config.defaults.showThumbs),
      indexOpen: readFlag(saved.indexOpen, config.defaults.indexOpen),
      legendOpen: readFlag(saved.legendOpen, true),
      joinPaths: !!config.anchors?.goto && readFlag(saved.joinPaths, defaultJoinPaths(config)),
      wideFocus: readFlag(saved.wideFocus, false),
      planMarks: readFlag(saved.planMarks, hasConcepts),
      dimUnbuilt: readFlag(saved.dimUnbuilt, false),
      onlyBuilt: readFlag(saved.onlyBuilt, false),
      update: (patch: Partial<TreeViewState>) => setViewState(viewId, patch),
    }),
    [saved, config, setViewState, viewId, hasConcepts],
  );
};
