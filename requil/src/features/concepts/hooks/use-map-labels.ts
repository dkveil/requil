import { useMemo } from 'react';
import { MapPanelLabelsSchema, readDetailsConfig, type MapPanelLabels } from '@core/views';
import { useBundle } from '@entities/project';

const DEFAULT_LABELS = MapPanelLabelsSchema.parse({});

export const useMapLabels = (): MapPanelLabels => {
  const bundle = useBundle();
  return useMemo(() => (bundle ? readDetailsConfig(bundle).switches.map : DEFAULT_LABELS), [bundle]);
};
