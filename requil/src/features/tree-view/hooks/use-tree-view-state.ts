import { useMemo } from 'react';
import { useProjectActions, useViewState } from '@entities/project';
import { isTreeCardMode, TREE_FALLBACK_CARD_MODE, type TreeCardMode, type TreeViewConfig } from '@core/views/tree-view.schema';
import { useReferenceMode } from '@shared/lib/theme';

export type TreeViewState = {
  focus: string;
  spotlight: string;
  hidden: string[];
  cardMode: TreeCardMode;
  showThumbs: boolean;
  indexOpen: boolean;
  legendOpen: boolean;
};

export type UseTreeViewStateResult = TreeViewState & {
  isReference: boolean;
  update: (patch: Partial<TreeViewState>) => void;
};

const NOTHING_HIDDEN: string[] = [];

const readFlag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

const readText = (value: unknown) => (typeof value === 'string' ? value : '');

const readIds = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : NOTHING_HIDDEN);

const readCardMode = (value: unknown, config: TreeViewConfig, isReference: boolean): TreeCardMode => {
  const mode = isTreeCardMode(value) ? value : config.defaults.cardMode;
  return !isReference && mode === 'auto' ? TREE_FALLBACK_CARD_MODE : mode;
};

export const useTreeViewState = (viewId: string, config: TreeViewConfig): UseTreeViewStateResult => {
  const saved = useViewState(viewId);
  const { setViewState } = useProjectActions();
  const isReference = useReferenceMode();
  return useMemo(
    () => ({
      focus: isReference ? readText(saved.focus) : '',
      spotlight: isReference ? '' : readText(saved.spotlight),
      hidden: isReference ? NOTHING_HIDDEN : readIds(saved.hidden),
      cardMode: readCardMode(saved.cardMode, config, isReference),
      showThumbs: readFlag(saved.showThumbs, config.defaults.showThumbs),
      indexOpen: readFlag(saved.indexOpen, config.defaults.indexOpen),
      legendOpen: readFlag(saved.legendOpen, true),
      isReference,
      update: (patch: Partial<TreeViewState>) => setViewState(viewId, patch),
    }),
    [saved, config, setViewState, viewId, isReference],
  );
};
