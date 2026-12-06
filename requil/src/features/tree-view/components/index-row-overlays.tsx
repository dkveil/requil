import type { RowOverlayApi } from '../hooks/use-row-overlay';
import { IndexRowMenu } from './index-row-menu';
import { useTreeViewContext } from './tree-view-context';

type IndexRowOverlaysProps = { overlays: RowOverlayApi };

export const IndexRowOverlays = ({ overlays }: IndexRowOverlaysProps) => {
  const { model, dialogs } = useTreeViewContext();
  const { overlay } = overlays;
  const node = overlay ? model.everyNode.find((item) => item.id === overlay.entryId) : null;
  if (!overlay || !node) return null;
  return (
    <IndexRowMenu
      node={node}
      label={model.indexLabel(node) || node.id}
      anchor={overlay.anchor}
      triggerRef={overlays.triggerRef}
      onPlan={() => {
        overlays.close();
        dialogs.openPlan(node.id);
      }}
      onClose={overlays.close}
      onReturnFocus={overlays.closeToTrigger}
    />
  );
};
