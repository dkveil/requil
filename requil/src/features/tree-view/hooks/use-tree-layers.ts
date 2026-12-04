import type { TreeModel } from '../model/tree-model';
import type { Spotlight } from '../model/spotlight';
import type { TreeViewState, UseTreeViewStateResult } from './use-tree-view-state';
import type { ViewRequest } from './use-view-requests';

type UseTreeLayersParams = {
  model: TreeModel | null;
  state: UseTreeViewStateResult;
  spot: Spotlight;
  isVisible: (id: string) => boolean;
  request: (request: ViewRequest) => void;
  clearSelection: () => void;
};

export type TreeLayerActions = {
  reveal: (id: string) => void;
  toggleSpotlight: (id: string) => void;
  clearSpotlight: () => void;
  toggleHidden: (id: string) => void;
  showAll: () => void;
};

export const useTreeLayers = ({ model, state, spot, isVisible, request, clearSelection }: UseTreeLayersParams): TreeLayerActions => {
  const { focus, spotlight, hidden } = state;
  const pathOf = (id: string) => [id, ...(model?.ancestorsOf(id) ?? [])];
  const unhidden = (id: string) => {
    const path = pathOf(id);
    return path.some((item) => hidden.includes(item)) ? { hidden: hidden.filter((item) => !path.includes(item)) } : {};
  };
  const apply = (patch: Partial<TreeViewState>) => {
    if (Object.keys(patch).length) state.update(patch);
  };

  const reveal = (id: string) =>
    apply({
      ...(!!focus && !isVisible(id) && { focus: '' }),
      ...(!!spot && !spot.has(id) && { spotlight: '' }),
      ...unhidden(id),
    });

  const clearSpotlight = () => {
    if (spotlight) state.update({ spotlight: '' });
    clearSelection();
    request({ type: 'fit', animate: true });
  };

  const toggleSpotlight = (id: string) => {
    if (!id || id === spotlight) return clearSpotlight();
    state.update({ spotlight: id, ...unhidden(id) });
    clearSelection();
    request({ type: 'fit', spot: true, animate: true });
  };

  const toggleHidden = (id: string) => {
    const isHidden = hidden.includes(id);
    const coversSpotlight = !isHidden && !!spotlight && pathOf(spotlight).includes(id);
    state.update({ hidden: isHidden ? hidden.filter((item) => item !== id) : [...hidden, id], ...(coversSpotlight && { spotlight: '' }) });
    if (spot) request({ type: 'fit', spot: !coversSpotlight, animate: true });
  };

  const showAll = () => {
    state.update({ hidden: [] });
    if (spot) request({ type: 'fit', spot: true, animate: true });
  };

  return { reveal, toggleSpotlight, clearSpotlight, toggleHidden, showAll };
};
