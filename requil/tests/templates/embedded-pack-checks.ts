import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { parse } from 'yaml';
import { combinePackFiles, packLayoutOf, type PackFiles } from '@core/packs';
import { loadPack } from '@server/packs';

type Check = { label: string; ok: boolean; detail?: string };

type ProjectRecord = { views?: string[]; packs?: { id?: string; version?: string }[] };

const DETAILS_FILE = 'details.yaml';
const PROJECT_FILE = 'project.yaml';

const readYaml = (file: string): unknown => (existsSync(file) ? parse(readFileSync(file, 'utf8')) : null);

const detailKinds = (value: unknown): Record<string, unknown> => {
  const kinds = typeof value === 'object' && value != null && 'kinds' in value ? value.kinds : null;
  return typeof kinds === 'object' && kinds != null ? (kinds as Record<string, unknown>) : {};
};

const copiedFiles = (files: PackFiles) => {
  const layout = packLayoutOf(files);
  return [layout.kinds, layout.cards, layout.views, layout.plugins].flatMap((group) => [...group.values()].flat());
};

const differentFiles = (dir: string, files: PackFiles) =>
  copiedFiles(files).filter((file) => !existsSync(join(dir, file)) || readFileSync(join(dir, file), 'utf8') !== files[file]);

const differentLayouts = (dir: string, files: PackFiles) => {
  const project = detailKinds(readYaml(join(dir, DETAILS_FILE)));
  const pack = detailKinds(files[DETAILS_FILE] == null ? null : parse(files[DETAILS_FILE]));
  return Object.keys(pack).filter((kind) => !isDeepStrictEqual(project[kind], pack[kind]));
};

const embeddedPackChecks = (dir: string, label: string, packsRoot: string, packId: string, record: ProjectRecord): Check[] => {
  const loaded = loadPack(packsRoot, packId);
  if (!loaded) return [{ label: `${label}: records the pack ${packId} that exists in templates/packs`, ok: false }];
  const sources = [...(loaded.source.includes ?? []), loaded.source];
  const files = combinePackFiles(sources);
  const recorded = record.packs ?? [];
  const staleRecords = sources.filter((source) => !recorded.some((entry) => entry.id === source.id && entry.version === source.version));
  const views = [...packLayoutOf(files).views.keys()];
  const missingViews = views.filter((view) => !(record.views ?? []).includes(view));
  const changed = differentFiles(dir, files);
  const layouts = differentLayouts(dir, files);
  return [
    { label: `${label}: the files of the pack ${packId} equal what an install writes`, ok: !changed.length, detail: changed.join(', ') },
    { label: `${label}: the detail layouts of the pack ${packId} equal what an install writes`, ok: !layouts.length, detail: layouts.join(', ') },
    { label: `${label}: project.yaml records ${sources.map((source) => `${source.id} ${source.version}`).join(' and ')}`, ok: !staleRecords.length, detail: staleRecords.map((source) => source.id).join(', ') },
    { label: `${label}: project.yaml lists the views of the pack ${packId}`, ok: !missingViews.length, detail: missingViews.join(', ') },
  ];
};

const coveredByOther = (packsRoot: string, packIds: string[], packId: string) =>
  packIds.some((other) => other !== packId && (loadPack(packsRoot, other)?.manifest.includes ?? []).includes(packId));

export const templatePackChecks = (dir: string, label: string, packsRoot: string): Check[] => {
  const record = (readYaml(join(dir, PROJECT_FILE)) ?? {}) as ProjectRecord;
  const packIds = (record.packs ?? []).map((entry) => entry.id ?? '');
  return packIds.filter((packId) => !coveredByOther(packsRoot, packIds, packId)).flatMap((packId) => embeddedPackChecks(dir, label, packsRoot, packId, record));
};
