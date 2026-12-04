import { FEATURE_TARGET } from '@core/data';
import type { Bundle } from '@core/model';
import { createSwitchEngine } from '@core/switches';

import { formatAddress, parseAddress } from '../address';
import type { ProjectIndex } from '../index.types';

export type SwitchReportLine = { text: string; target: string };

export type SwitchReportGroup = { id: string; title: string; lines: SwitchReportLine[] };

export type SwitchReport = { address: string; name: string; cost: string; requires: string[]; groups: SwitchReportGroup[] };

export type SwitchReportResult = { report: SwitchReport } | { error: string };

export const switchReport = (bundle: Bundle, index: ProjectIndex, text: string): SwitchReportResult => {
  const switchKind = index.switchKind;
  const engine = createSwitchEngine(bundle);
  if (!switchKind || !engine.enabled) return { error: 'The project has no switches (switches.yaml).' };
  const { kind, id } = parseAddress(text.trim());
  if (kind && kind !== switchKind && kind !== FEATURE_TARGET) return { error: `Switches are entities of kind ${switchKind}, not ${kind}.` };
  const view = engine.switchView(id);
  if (!view) {
    const known = engine.switches().map((item) => item.id).filter((item) => item.includes(id) || id.includes(item)).slice(0, 3);
    return { error: `There is no switch “${id}”.${known.length ? ` Did you mean: ${known.join(', ')}?` : ''}` };
  }
  const groups = engine.impact(id).groups.filter((group) => group.lines.length).map((group) => ({
    id: group.id,
    title: group.title,
    lines: group.lines.map((line) => ({ text: line.text, target: line.target ? formatAddress(line.target.kind, line.target.id) : '' })),
  }));
  return {
    report: {
      address: formatAddress(switchKind, id),
      name: view.name,
      cost: engine.cost(id).label,
      requires: view.requires.map((item) => formatAddress(switchKind, item)),
      groups,
    },
  };
};
