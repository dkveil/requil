import { useMemo, useState } from 'react';
import type { ViewProps } from '@core/model';
import { resolveConceptColors, StagePlanDialog } from '@features/concepts';
import { useBundle } from '@entities/project';
import { useStagesView } from '../hooks/use-stages-view';
import { ConceptDoc } from './concept-doc';
import '../stages-view.css';

export const StagesView = ({ view }: ViewProps) => {
  const bundle = useBundle();
  const { error, concepts } = useStagesView(view);
  const [planning, setPlanning] = useState<string | null>(null);
  const colors = useMemo(() => resolveConceptColors(bundle?.concepts ?? []), [bundle]);
  if (error != null) {
    return (
      <section className="bp-shell-message" role="alert">
        <h2>{view.name}</h2>
        <p>Invalid stages configuration: {error}</p>
      </section>
    );
  }
  const planned = planning ? bundle?.concepts.find((concept) => concept.id === planning) : null;
  return (
    <section className="bp-stages-view" data-view={view.id}>
      <div className="bp-stages-page">
        {concepts && !concepts.length && <p className="bp-stages-none">This project has no concepts yet. Create one in the map panel, then plan it into stages.</p>}
        {concepts?.map((concept) => (
          <ConceptDoc key={concept.id} concept={concept} color={colors.get(concept.id) ?? ''} onPlanStages={() => setPlanning(concept.id)} />
        ))}
      </div>
      {planned && <StagePlanDialog concept={planned} onClose={() => setPlanning(null)} />}
    </section>
  );
};
