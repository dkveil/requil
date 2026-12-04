import { PACK_ITEM_TYPES, type PackContents, type PackItem, type PackItemType, type PackPlan } from '@core/model';

export type PackItemGroup = { type: PackItemType; label: string; ids: string[] };

const GROUP_LABELS: Record<PackItemType, string> = {
  kind: 'kinds',
  card: 'card templates',
  view: 'views',
  plugin: 'plugins',
  details: 'detail layouts',
  entity: 'sample entities',
  pack: 'pack record',
};

export const groupPackItems = (items: PackItem[]): PackItemGroup[] =>
  PACK_ITEM_TYPES.flatMap((type) => {
    const ids = items.filter((item) => item.type === type).map((item) => item.id);
    return ids.length ? [{ type, label: GROUP_LABELS[type], ids }] : [];
  });

export const describePackItems = (items: PackItem[]) =>
  groupPackItems(items)
    .map((group) => `${group.label} ${group.ids.join(', ')}`)
    .join('; ');

export const describePackContents = (contents: PackContents) =>
  [
    ...(contents.kinds.length ? [`kinds: ${contents.kinds.join(', ')}`] : []),
    ...(contents.cards.length ? [`cards: ${contents.cards.join(', ')}`] : []),
    ...(contents.views.length ? [`views: ${contents.views.join(', ')}`] : []),
    ...(contents.details ? ['detail layouts'] : []),
    ...(contents.plugins.length ? [`plugins: ${contents.plugins.join(', ')}`] : []),
    ...(contents.sample_entities ? [`samples: ${contents.sample_entities}`] : []),
  ].join('; ');

const itemLines = (title: string, items: PackItem[]) => (items.length ? [`${title}: ${describePackItems(items)}`] : []);

export const describePackIncludes = (plan: PackPlan): string[] =>
  plan.includes.map((include) => `${include.id} ${include.version}${include.installed ? ', already installed: left as it is' : ''}`);

export const describePackTabGroups = (plan: PackPlan): string[] => plan.tabGroups.map((group) => `${group.name}: ${group.views.join(', ')}`);

const listLines = (title: string, lines: string[]) => (lines.length ? [`${title}: ${lines.join('; ')}`] : []);

export const formatPackPlan = (plan: PackPlan): string[] => [
  `Pack ${plan.pack.id} ${plan.pack.version} into project ${plan.project}: ${plan.ready ? 'ready' : 'refused'}`,
  ...listLines('includes', describePackIncludes(plan)),
  ...(plan.missing.length ? [`missing kinds: ${plan.missing.join(', ')}`] : []),
  ...itemLines('conflicts', plan.conflicts),
  ...(plan.refusal ? [`refused: ${plan.refusal}`] : []),
  ...itemLines(plan.ready ? 'adds' : 'would add', plan.added),
  ...itemLines('skips', plan.skipped),
  ...listLines('tab groups', describePackTabGroups(plan)),
  ...(plan.files.length ? [`files (${plan.files.length}):`, ...plan.files.map((file) => `  ${file}`)] : []),
];
