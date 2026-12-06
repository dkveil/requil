import { AreaPlanDialog, StagePlanDialog } from '@features/concepts';
import { entryArea } from '../model/entry-area';
import { useTreeViewContext } from './tree-view-context';

const TRAILING_ELLIPSIS = /…$/;

export const TreeDialogs = () => {
  const { model, dialogs } = useTreeViewContext();
  const { dialog } = dialogs;
  if (!dialog) return null;
  if (dialog.name === 'stages') {
    const concept = model.bundle.concepts.find((candidate) => candidate.id === dialog.conceptId);
    return concept ? <StagePlanDialog concept={concept} onClose={dialogs.close} /> : null;
  }
  const node = model.everyNode.find((item) => item.id === dialog.nodeId);
  if (!node) return null;
  return <AreaPlanDialog title={model.config.labels.planArea.replace(TRAILING_ELLIPSIS, '')} request={entryArea(model, node)} onClose={dialogs.close} />;
};
