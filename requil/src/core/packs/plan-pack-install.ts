import { DETAILS_FILE, PLUGINS_DIR, PROJECT_FILE } from '@core/bundle';
import type { PackInclude, PackInstallOptions, PackItem, PackItemType, PackPlan, PackRequires, ProjectPack } from '@core/model';
import { combinePackFiles, combineViewOrder } from './combine-pack-files';
import { mergeDetails } from './merge-details';
import { mergeProjectConfig } from './merge-project-config';
import { describePackItems } from './pack-items';
import { isSampleEntityFile, packLayoutOf, sampleEntityAddress, type PackFiles, type PackLayout } from './pack-layout';
import { packTabGroups } from './pack-tab-groups';

export type PackSource = { id: string; version: string; requires: PackRequires; files: PackFiles; viewOrder?: string[]; includes?: PackSource[] };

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

const offeredItems = (layout: PackLayout, packIds: string[], viewOrder: string[]): PackItem[] => [
  ...ITEM_GROUPS.flatMap(({ group, type }) => {
    const keys = [...layout[group].keys()];
    return (group === 'views' ? orderedKeys(keys, viewOrder) : keys).map((id) => ({ type, id }));
  }),
  ...packIds.map((id): PackItem => ({ type: 'pack', id })),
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

const includedPacks = (pack: PackSource, project: ProjectSnapshot): PackInclude[] =>
  (pack.includes ?? []).map((include) => ({ id: include.id, version: include.version, installed: project.packs.some((recorded) => recorded.id === include.id) }));

const sourcesToInstall = (pack: PackSource, includes: PackInclude[]) => [
  ...(pack.includes ?? []).filter((include) => includes.some((entry) => entry.id === include.id && !entry.installed)),
  pack,
];

const missingKinds = (sources: PackSource[], layout: PackLayout, project: ProjectSnapshot) => [
  ...new Set(sources.flatMap((source) => source.requires.kinds).filter((kind) => !project.kinds.includes(kind) && !layout.kinds.has(kind))),
];

export const planPackInstall = (pack: PackSource, project: ProjectSnapshot, options: PackInstallOptions): PackInstallPlanning => {
  const includes = includedPacks(pack, project);
  const sources = sourcesToInstall(pack, includes);
  const files = combinePackFiles(sources);
  const viewOrder = combineViewOrder([...sources].reverse());
  const layout = packLayoutOf(files);
  const records = sources.map((source): ProjectPack => ({ id: source.id, version: source.version }));
  const missing = missingKinds(sources, layout, project);
  const offered = offeredItems(layout, records.map((record) => record.id), viewOrder);
  const conflicts = offered.filter((item) => existingIds(project, item.type).includes(item.id));
  const fresh = offered.filter((item) => !conflicts.includes(item));
  const addedKinds = idsOf(fresh, 'kind');
  const addedViews = idsOf(fresh, 'view');
  const addedPlugins = idsOf(fresh, 'plugin');
  const entities = planEntities(files, layout, addedKinds, options.samples);
  const details = planDetails(files, layout, project, addedKinds);
  const projectText = mergeProjectConfig(project.projectText, {
    views: addedViews,
    existingViews: project.views,
    plugins: addedPlugins.map((id) => `${PLUGINS_DIR}/${id}`),
    packs: records,
  });
  const writes = [
    ...ITEM_GROUPS.flatMap(({ group, type }) => groupWrites(files, layout, group, idsOf(fresh, type))),
    ...details.writes,
    ...entities.writes,
    { path: PROJECT_FILE, text: projectText },
  ];
  const added = [...fresh.filter((item) => item.type !== 'pack'), ...details.added, ...entities.added, ...fresh.filter((item) => item.type === 'pack')];
  const refusal = refusalOf(missing, conflicts, options);
  const tabGroups = packTabGroups(files, layout, orderedKeys(addedViews, viewOrder));
  const base = { pack: { id: pack.id, version: pack.version }, project: project.id, missing, conflicts, added, includes, tabGroups };
  if (refusal) return { plan: { ...base, ready: false, refusal, skipped: [], files: [] }, writes: [] };
  const paths = writes.map((write) => write.path).sort();
  return { plan: { ...base, ready: true, refusal: null, skipped: [...conflicts, ...entities.skipped], files: paths }, writes };
};
