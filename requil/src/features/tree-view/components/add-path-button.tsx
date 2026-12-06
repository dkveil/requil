import { Icon } from '@shared/components';
import { placeRoot } from '../model/step-places';
import { useTreeViewContext } from './tree-view-context';

export const AddPathButton = () => {
  const { model, dialogs } = useTreeViewContext();
  const place = placeRoot(model);
  if (!place) return null;
  const { labels } = model.config;
  return (
    <button type="button" className="bp-add-path" data-bp-action="add-path" onClick={() => dialogs.openStep(place, labels.addPath)}>
      <Icon name="plus" size={12} />
      {labels.addPath}
    </button>
  );
};
