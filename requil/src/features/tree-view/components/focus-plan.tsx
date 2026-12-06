import { useTreeViewContext } from './tree-view-context';

type FocusPlanProps = { entryId: string };

export const FocusPlan = ({ entryId }: FocusPlanProps) => {
  const { model, dialogs } = useTreeViewContext();
  const node = entryId ? model.everyNode.find((item) => item.id === entryId) : null;
  if (!node || !model.canPlanArea(node)) return null;
  const { labels } = model.config;
  const plan = model.planOf(node);
  return (
    <div className="bp-focus-plan bp-plan-action" data-bp-focus-plan={entryId}>
      <span>
        {labels.stage}: <b>{plan?.label ?? labels.notPlanned}</b>
      </span>
      <button type="button" data-bp-action="plan-focused" onClick={() => dialogs.openPlan(node.id)}>
        {labels.planFocused}
      </button>
    </div>
  );
};
