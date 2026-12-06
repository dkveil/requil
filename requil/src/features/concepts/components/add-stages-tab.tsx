import { useAddStagesTab } from '../hooks/use-add-stages-tab';

type AddStagesTabProps = { label?: string; className?: string };

const DEFAULT_LABEL = 'Add a Stages tab';
const TITLE = 'A tab that keeps the documentation of the stages: notes, scope and briefs';

export const AddStagesTab = ({ label = DEFAULT_LABEL, className }: AddStagesTabProps) => {
  const tab = useAddStagesTab();
  if (!tab.isOffered) return null;
  return (
    <button type="button" className={className} data-bp-action="add-stages-tab" title={TITLE} disabled={tab.isPending} onClick={tab.add}>
      {label}
    </button>
  );
};
