import type { ImpactLine } from '@core/impact';

import type { DetailsBlock, DetailsContext, DetailsListItem } from './details-model.types';
import type { DetailsSubject } from './details-subject';
import { resolveGo } from './resolve-go';

const LINKS_CLASS = 'links';
const GO_CLASS = 'go';

const isSubjectOn = (context: DetailsContext, subject: DetailsSubject): boolean => !!context.switchState.values[subject.id];

const impactItem = (context: DetailsContext, line: ImpactLine, isOn: boolean): DetailsListItem => {
  if (!line.target) return { type: 'text', text: line.text };
  const resolved = resolveGo(context, line.target.kind, line.target.id);
  if (!resolved.isShown) return { type: 'muted', text: line.text, label: isOn ? resolved.hidden.on : resolved.hidden.off };
  return { type: 'link', link: { text: line.text, label: resolved.label, className: GO_CLASS, go: resolved.go } };
};

export const buildImpactBlocks = (context: DetailsContext, subject: DetailsSubject, groupIds?: string[]): DetailsBlock[] => {
  if (!context.engine.switchView(subject.id) || subject.kind !== context.engine.config?.kind) return [];
  const isOn = isSubjectOn(context, subject);
  return context.engine
    .impact(subject.id)
    .groups.filter((group) => (!groupIds || groupIds.includes(group.id)) && group.lines.length)
    .flatMap((group): DetailsBlock[] => [
      { type: 'heading', text: group.title },
      { type: 'list', className: LINKS_CLASS, items: group.lines.map((line) => impactItem(context, line, isOn)) },
    ]);
};
