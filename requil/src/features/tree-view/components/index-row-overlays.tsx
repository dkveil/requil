import { AreaPlanDialog } from '@features/concepts';
import type { RowOverlayApi } from '../hooks/use-row-overlay';
import { entryArea } from '../model/entry-area';
import { IndexRowMenu } from './index-row-menu';
import { useTreeViewContext } from './tree-view-context';

type IndexRowOverlaysProps = { overlays: RowOverlayApi };

const TRAILING_ELLIPSIS = /…$/;

export const IndexRowOverlays = ({ overlays }: IndexRowOverlaysProps) => {
  const { model } = useTreeViewContext();
  const { overlay } = overlays;
  const node = overlay ? model.everyNode.find((item) => item.id === overlay.entryId) : null;
  if (!overlay || !node) return null;
  if (overlay.name === 'plan') return <AreaPlanDialog title={model.config.labels.planArea.replace(TRAILING_ELLIPSIS, '')} request={entryArea(model, node)} onClose={overlays.close} />;
  return (
    <IndexRowMenu
      node={node}
      label={model.indexLabel(node) || node.id}
      anchor={overlay.anchor}
      triggerRef={overlays.triggerRef}
      onPlan={() => overlays.startPlan(node.id)}
      onClose={overlays.close}
      onReturnFocus={overlays.closeToTrigger}
    />
  );
};
