import { useMemo } from 'react';
import type { ViewDef } from '@core/model';
import { loadSwitchesConfig } from '@core/switches';
import { parseStagesViewConfig, projectPlanNodes, StagesLabelsSchema } from '@core/views';
import { useBundle, useProjectIndex } from '@entities/project';
import { useMapLabels } from '@features/concepts';
import { buildStagesDoc } from '../model/build-stages-doc';

const DEFAULT_LABELS = StagesLabelsSchema.parse({});

export const useStagesView = (view: ViewDef) => {
  const parsed = useMemo(() => parseStagesViewConfig(view), [view]);
  const bundle = useBundle();
  const index = useProjectIndex();
  const conceptIds = parsed.config?.concepts;
  const { notPlanned } = useMapLabels();
  const concepts = useMemo(() => {
    if (!bundle || !index || !parsed.config) return null;
    const switchKind = loadSwitchesConfig(bundle).config?.kind ?? '';
    return buildStagesDoc({ bundle, nodes: projectPlanNodes(bundle), index, switchKind, unplannedName: notPlanned, conceptIds });
  }, [bundle, index, parsed.config, conceptIds, notPlanned]);
  return { error: parsed.error, concepts, labels: parsed.config?.labels ?? DEFAULT_LABELS };
};
