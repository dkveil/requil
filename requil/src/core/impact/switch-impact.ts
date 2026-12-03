import type { ImpactGroup, ImpactInput, ImpactLine, ImpactTarget, SwitchImpact } from './impact.types';
import { overlayImpact } from './overlay-impact';
import { scanImpact } from './scan-impact';

export const switchImpact = (input: ImpactInput): SwitchImpact => {
  const lines = new Map<string, ImpactLine[]>(input.config.impact.groups.map((group) => [group.id, []]));
  const collect = (groupId: string, text: string, target?: ImpactTarget) => {
    const list = lines.get(groupId) ?? [];
    if (!list.some((line) => line.text === text)) list.push(target ? { text, target } : { text });
    lines.set(groupId, list);
  };
  for (const scan of input.config.impact.scans) scanImpact(input, scan, collect);
  overlayImpact(input, collect);
  const groups: ImpactGroup[] = input.config.impact.groups.map((group) => {
    const found = lines.get(group.id) ?? [];
    return { id: group.id, title: group.title, lines: !found.length && group.empty ? [{ text: group.empty }] : found };
  });
  return { groups };
};
