import type { Bundle } from '@core/model';
import { createSwitchEngine, type SwitchEngine } from '@core/switches';

import { formatAddress } from './address';
import type { ImpactRow } from './index.types';

export const impactRowsFor = (engine: SwitchEngine, switchKind: string, switchId: string): ImpactRow[] =>
  engine.impact(switchId).groups.flatMap((group) =>
    group.lines
      .filter((line) => line.target)
      .map((line) => ({
        switch: formatAddress(switchKind, switchId),
        group: group.id,
        target: line.target ? formatAddress(line.target.kind, line.target.id) : '',
        text: line.text,
      })),
  );

export const buildImpactRows = (bundle: Bundle, switchKind: string | null): ImpactRow[] => {
  if (!switchKind) return [];
  const engine = createSwitchEngine(bundle);
  if (!engine.enabled) return [];
  return engine.switches().flatMap((view) => impactRowsFor(engine, switchKind, view.id));
};
