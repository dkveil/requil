import { useState } from 'react';
import { conceptStages } from '@core/concepts';
import { STAGES_VIEW_TYPE } from '@core/views';
import { reportSaveError, useBundle, useProjectActions } from '@entities/project';

const STAGES_VIEW_NAME = 'Stages';

export const useAddStagesTab = () => {
  const bundle = useBundle();
  const { createView } = useProjectActions();
  const [isPending, setIsPending] = useState(false);
  const hasStages = !!bundle?.concepts.some((concept) => conceptStages(concept).length > 0);
  const hasView = !!bundle?.views.some((view) => view.type === STAGES_VIEW_TYPE);
  return {
    isOffered: hasStages && !hasView,
    isPending,
    add: () => {
      setIsPending(true);
      createView({ type: STAGES_VIEW_TYPE, name: STAGES_VIEW_NAME })
        .catch(reportSaveError)
        .finally(() => setIsPending(false));
    },
  };
};
