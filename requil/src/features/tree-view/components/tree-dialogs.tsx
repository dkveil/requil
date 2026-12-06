import { useProjectActions } from '@entities/project';
import { AreaPlanDialog, StagePlanDialog } from '@features/concepts';
import { entryArea } from '../model/entry-area';
import { AddStepDialog } from './add-step-dialog';
import { AddTransitionDialog } from './add-transition-dialog';
import { useTreeViewContext } from './tree-view-context';

const TRAILING_ELLIPSIS = /…$/;

export const TreeDialogs = () => {
  const { model, dialogs, viewId } = useTreeViewContext();
  const { navigate } = useProjectActions();
  const { dialog } = dialogs;
  if (!dialog) return null;
  const handleCreated = (kind: string, id: string) => {
    dialogs.close();
    navigate({ view: viewId, kind, id });
  };
  if (dialog.name === 'stages') {
    const concept = model.bundle.concepts.find((candidate) => candidate.id === dialog.conceptId);
    return concept ? <StagePlanDialog concept={concept} onClose={dialogs.close} /> : null;
  }
  if (dialog.name === 'step') return <AddStepDialog place={dialog.place} title={dialog.title} onCreated={handleCreated} onClose={dialogs.close} />;
  if (dialog.name === 'transition') return <AddTransitionDialog place={dialog.place} title={dialog.title} onCreated={handleCreated} onClose={dialogs.close} />;
  const node = model.everyNode.find((item) => item.id === dialog.nodeId);
  if (!node) return null;
  return <AreaPlanDialog title={model.config.labels.planArea.replace(TRAILING_ELLIPSIS, '')} request={entryArea(model, node)} texts={model.config.labels.planDialog} onClose={dialogs.close} />;
};
