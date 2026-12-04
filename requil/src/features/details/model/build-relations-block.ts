import { isKnownTargetKind, VIRTUAL_KIND_LABELS } from '@core/data';
import { render } from '@core/template';
import { DEFAULT_RELATION_LABELS, type RelationsBlockConfig, type RelationsLabels } from '@core/views';

import type { DetailsBlock, DetailsContext, DetailsLink, RelationsGroupModel, RelationsItem, RelationsSection } from './details-model.types';
import { encodeDetailsKey } from './details-target';
import { isMentionGroup, relationGroups, type RelationEnd, type RelationGroup } from './relation-groups';

const LINK_CLASS = 'go';

const kindLabel = (context: DetailsContext, group: RelationGroup): string => {
  const kinds = group.alias ? context.bundle.linked[group.alias]?.kinds : context.bundle.kinds;
  const kind = kinds?.[group.kind];
  const label = kind?.plural ?? kind?.name ?? VIRTUAL_KIND_LABELS[group.kind]?.plural ?? group.kind;
  return group.alias ? `${group.alias}: ${label}` : label;
};

const relationLabel = (labels: RelationsLabels, rel: string) => labels.rels[rel] ?? DEFAULT_RELATION_LABELS[rel] ?? rel;

const endLink = (context: DetailsContext, end: RelationEnd): DetailsLink | null => {
  if (end.alias || !isKnownTargetKind(context.bundle, end.kind)) return null;
  return { text: end.title, label: end.element ?? undefined, className: LINK_CLASS, details: encodeDetailsKey(context.engine, end.kind, end.id) };
};

const toItem = (context: DetailsContext, end: RelationEnd): RelationsItem => ({
  text: end.element ? `${end.title} #${end.element}` : end.title,
  path: end.path,
  link: endLink(context, end),
});

const toGroupModel = (context: DetailsContext, group: RelationGroup, limit: number): RelationsGroupModel => {
  const labels = context.config.relations;
  const hidden = group.total - Math.min(group.total, limit);
  return {
    rel: group.rel,
    kind: group.kind,
    heading: kindLabel(context, group),
    relLabel: isMentionGroup(group) ? (group.direction === 'out' ? labels.outgoing : labels.incoming) : relationLabel(labels, group.rel),
    total: group.total,
    items: group.ends.slice(0, limit).map((end) => toItem(context, end)),
    more: hidden ? render(labels.more, { bundle: context.bundle, scope: { value: { count: hidden } } }) : '',
  };
};

const section = (title: string, isWeak: boolean, groups: RelationsGroupModel[]): RelationsSection[] => (groups.length ? [{ title, isWeak, groups }] : []);

export const buildRelationsBlock = (context: DetailsContext, kind: string, id: string, block: RelationsBlockConfig): DetailsBlock[] => {
  if (!context.index) return [];
  const labels = context.config.relations;
  const groups = relationGroups(context.bundle, context.index, kind, id);
  const strong = groups.filter((group) => !isMentionGroup(group));
  const models = (list: RelationGroup[]) => list.map((group) => toGroupModel(context, group, block.limit));
  const sections = [
    ...section(labels.outgoing, false, models(strong.filter((group) => group.direction === 'out'))),
    ...section(labels.incoming, false, models(strong.filter((group) => group.direction === 'in'))),
    ...(block.mentions ? section(labels.mentions, true, models(groups.filter(isMentionGroup))) : []),
  ];
  return sections.length ? [{ type: 'relations', title: block.title ?? labels.title, sections }] : [];
};
