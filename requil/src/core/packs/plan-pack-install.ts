import { DETAILS_FILE, PLUGINS_DIR, PROJECT_FILE } from '@core/bundle';
import type { PackInstallOptions, PackItem, PackItemType, PackPlan, PackRequires, ProjectPack } from '@core/model';
import { mergeDetails } from './merge-details';
import { mergeProjectConfig } from './merge-project-config';
import { describePackItems } from './pack-items';
import { isSampleEntityFile, packLayoutOf, sampleEntityAddress, type PackFiles, type PackLayout } from './pack-layout';

export type PackSource = { id: string; version: string; requires: PackRequires; files: PackFiles; viewOrder?: string[] };

export type ProjectSnapshot = {
  id: string;
  projectText: string;
  detailsText: string | null;
  kinds: string[];
  cards: string[];
  views: string[];
  plugins: string[];
  packs: ProjectPack[];
};

export type PackWrite = { path: string; text: string };

export type PackInstallPlanning = { plan: PackPlan; writes: PackWrite[] };

type ItemGroup = 'kinds' | 'cards' | 'views' | 'plugins';

const ITEM_GROUPS: { group: ItemGroup; type: PackItemType }[] = [
  { group: 'kinds', type: 'kind' },
  { group: 'cards', type: 'card' },
  { group: 'views', type: 'view' },
  { group: 'plugins', type: 'plugin' },
];

const existingIds = (project: ProjectSnapshot, type: PackItemType): string[] => {
  if (type === 'kind') return project.kinds;
  if (type === 'card') return project.cards;
  if (type === 'view') return project.views;
  if (type === 'plugin') return project.plugins;
  if (type === 'pack') return project.packs.map((pack) => pack.id);
  return [];
};

const rankIn = (order: string[], id: string) => (order.includes(id) ? order.indexOf(id) : order.length);

const orderedKeys = (keys: string[], order: string[]) => [...keys].sort((left, right) => rankIn(order, left) - rankIn(order, right));

const offeredItems = (layout: PackLayout, packId: string, viewOrder: string[]): PackItem[] => [
  ...ITEM_GROUPS.flatMap(({ group, type }) => {
    const keys = [...layout[group].keys()];
    return (group === 'views' ? orderedKeys(keys, viewOrder) : keys).map((id) => ({ type, id }));
  }),
  { type: 'pack', id: packId },
];

const idsOf = (items: PackItem[], type: PackItemType) => items.filter((item) => item.type === type).map((item) => item.id);

const groupWrites = (files: PackFiles, layout: PackLayout, group: ItemGroup, ids: string[]): PackWrite[] =>
  ids.flatMap((id) => (layout[group].get(id) ?? []).map((path) => ({ path, text: files[path] ?? '' })));

type EntityPlan = { writes: PackWrite[]; added: PackItem[]; skipped: PackItem[] };

const planEntities = (files: PackFiles, layout: PackLayout, addedKinds: string[], samples: boolean): EntityPlan => {
  if (!samples) return { writes: [], added: [], skipped: [] };
  const plan: EntityPlan = { writes: [], added: [], skipped: [] };
  for (const [kind, paths] of layout.entities) {
    const items = paths.filter(isSampleEntityFile).map((path): PackItem => ({ type: 'entity', id: sampleEntityAddress(path) }));
    if (!addedKinds.includes(kind)) {
      plan.skipped.push(...items);
      continue;
    }
    plan.writes.push(...paths.map((path) => ({ path, text: files[path] ?? '' })));
    plan.added.push(...items);
  }
  return plan;
};

const planDetails = (files: PackFiles, layout: PackLayout, project: ProjectSnapshot, addedKinds: string[]) => {
  if (!layout.details || !addedKinds.length) return { writes: [], added: [] };
  const merged = mergeDetails(project.detailsText, files[layout.details] ?? '', addedKinds);
  if (!merged.kinds.length) return { writes: [], added: [] };
  return { writes: [{ path: DETAILS_FILE, text: merged.text }], added: merged.kinds.map((id): PackItem => ({ type: 'details', id })) };
};

const refusalOf = (missing: string[], conflicts: PackItem[], options: PackInstallOptions) => {
  if (missing.length) return `the project is missing required kinds: ${missing.join(', ')}`;
  if (conflicts.length && !options.skipExisting) return `already in the project: ${describePackItems(conflicts)}`;
  return null;
};

export const planPackInstall = (pack: PackSource, project: ProjectSnapshot, options: PackInstallOptions): PackInstallPlanning => {
  const layout = packLayoutOf(pack.files);
  const record = { id: pack.id, version: pack.version };
  const missing = pack.requires.kinds.filter((kind) => !project.kinds.includes(kind));
  const offered = offeredItems(layout, pack.id, pack.viewOrder ?? []);
  const conflicts = offered.filter((item) => existingIds(project, item.type).includes(item.id));
  const fresh = offered.filter((item) => !conflicts.includes(item));
  const addedKinds = idsOf(fresh, 'kind');
  const addedViews = idsOf(fresh, 'view');
  const addedPlugins = idsOf(fresh, 'plugin');
  const entities = planEntities(pack.files, layout, addedKinds, options.samples);
  const details = planDetails(pack.files, layout, project, addedKinds);
  const projectText = mergeProjectConfig(project.projectText, {
    views: addedViews,
    existingViews: project.views,
    plugins: addedPlugins.map((id) => `${PLUGINS_DIR}/${id}`),
    pack: record,
  });
  const writes = [
    ...ITEM_GROUPS.flatMap(({ group, type }) => groupWrites(pack.files, layout, group, idsOf(fresh, type))),
    ...details.writes,
    ...entities.writes,
    { path: PROJECT_FILE, text: projectText },
  ];
  const added = [...fresh.filter((item) => item.type !== 'pack'), ...details.added, ...entities.added, ...fresh.filter((item) => item.type === 'pack')];
  const refusal = refusalOf(missing, conflicts, options);
  const base = { pack: record, project: project.id, missing, conflicts, added };
  if (refusal) return { plan: { ...base, ready: false, refusal, skipped: [], files: [] }, writes: [] };
  const files = writes.map((write) => write.path).sort();
  return { plan: { ...base, ready: true, refusal: null, skipped: [...conflicts, ...entities.skipped], files }, writes };
};
