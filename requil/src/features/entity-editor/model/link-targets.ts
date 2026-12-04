import { CONCEPT_TARGET, FEATURE_TARGET, featureKindsOf, STAGE_TARGET, VIRTUAL_KIND_LABELS } from '@core/data';
import { foldText, type IndexEntity, type ProjectIndex } from '@core/index';
import { addressTitle } from '@features/details';

export type LinkTarget = { key: string; link: string; title: string; group: string; search: string };

export type LinkTargetGroup = { group: string; items: LinkTarget[] };

const MAX_SHOWN_TARGETS = 60;
const WORD_PATTERN = /\s+/;

const groupLabel = (index: ProjectIndex, kind: string) => {
  const def = index.bundle.kinds[kind];
  return def?.plural ?? def?.name ?? VIRTUAL_KIND_LABELS[kind]?.plural ?? kind;
};

const linkOf = (entity: IndexEntity, featureKinds: Set<string>) => (featureKinds.has(entity.kind) ? `${FEATURE_TARGET}/${entity.id}` : entity.address);

const groupOf = (index: ProjectIndex, entity: IndexEntity, featureKinds: Set<string>) =>
  featureKinds.has(entity.kind) ? groupLabel(index, FEATURE_TARGET) : groupLabel(index, entity.kind);

const groupRank = (kinds: string[], entity: IndexEntity, featureKinds: Set<string>) => {
  if (featureKinds.has(entity.kind)) return kinds.length;
  if (entity.kind === CONCEPT_TARGET) return kinds.length + 1;
  if (entity.kind === STAGE_TARGET) return kinds.length + 2;
  return kinds.indexOf(entity.kind);
};

const targetsCache = new WeakMap<ProjectIndex, LinkTarget[]>();

const buildLinkTargets = (index: ProjectIndex): LinkTarget[] => {
  const featureKinds = new Set(featureKindsOf(index.bundle));
  const kinds = Object.keys(index.bundle.kinds).filter((kind) => !featureKinds.has(kind));
  return index.entities
    .filter((entity) => !entity.owner && groupRank(kinds, entity, featureKinds) >= 0)
    .map((entity, position) => ({ entity, position, rank: groupRank(kinds, entity, featureKinds) }))
    .sort((left, right) => left.rank - right.rank || left.position - right.position)
    .map(({ entity }) => {
      const link = linkOf(entity, featureKinds);
      const title = addressTitle(index.bundle, index, entity.address);
      return { key: entity.address, link, title, group: groupOf(index, entity, featureKinds), search: foldText(`${link} ${entity.address} ${title}`) };
    });
};

export const linkTargetsOf = (index: ProjectIndex): LinkTarget[] => {
  const cached = targetsCache.get(index);
  if (cached) return cached;
  const built = buildLinkTargets(index);
  targetsCache.set(index, built);
  return built;
};

export const filterLinkTargets = (targets: LinkTarget[], query: string): LinkTarget[] => {
  const words = foldText(query).split(WORD_PATTERN).filter(Boolean);
  return targets.filter((target) => words.every((word) => target.search.includes(word))).slice(0, MAX_SHOWN_TARGETS);
};

export const groupLinkTargets = (targets: LinkTarget[]): LinkTargetGroup[] => {
  const groups = new Map<string, LinkTarget[]>();
  for (const target of targets) groups.set(target.group, [...(groups.get(target.group) ?? []), target]);
  return [...groups].map(([group, items]) => ({ group, items }));
};
