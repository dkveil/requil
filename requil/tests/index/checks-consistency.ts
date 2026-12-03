import { collectRefs, resolveRefTarget } from '@core/data';
import { baseAddress, buildProjectIndex, formatAddress, parseAddress, type ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';
import { loadProject } from '@server/project-fs';

const TARGET = 'table/account';

const addressExists = (bundle: Bundle, index: ProjectIndex, address: string) => {
  const { alias, kind, id } = parseAddress(address);
  if (!alias) return index.byAddress.has(baseAddress(address));
  return !!kind && !!bundle.linked[alias]?.entities[kind]?.some((entity) => entity.id === id);
};

const independentSources = (bundle: Bundle, target: string) => {
  const { kind: targetKind, id: targetId } = parseAddress(target);
  const sources = new Set<string>();
  for (const [kind, list] of Object.entries(bundle.entities)) {
    const def = bundle.kinds[kind];
    if (!def) continue;
    for (const entity of list) {
      const hits = collectRefs(def, entity.data).filter((ref) => {
        if (!ref.kinds.includes(targetKind ?? '')) return false;
        if (!ref.def) return ref.value === targetId;
        const target = resolveRefTarget(bundle, ref.def, ref.value);
        return target?.entity.kind === targetKind && target.entity.id === targetId;
      });
      if (hits.length) sources.add(formatAddress(kind, entity.id));
    }
  }
  return sources;
};

const sameSet = (left: Set<string>, right: Set<string>) => left.size === right.size && [...left].every((item) => right.has(item));

export const checkConsistency = (dir: string): string[] => {
  const bundle = loadProject(dir);
  const index = buildProjectIndex(bundle);
  const problems: string[] = [];
  const dangling = index.edges.filter((edge) => ['ref', 'item', 'child', 'key', 'embed'].includes(edge.rel) && !addressExists(bundle, index, edge.to));
  if (dangling.length) problems.push(`ref edges to missing addresses: ${dangling.slice(0, 5).map((edge) => `${edge.from} -> ${edge.to}`).join(', ')}`);
  const baseAddresses = new Set(index.nodes.filter((node) => !node.owner).map((node) => node.address));
  const fromIndex = new Set(
    index.edges.filter((edge) => baseAddress(edge.to) === TARGET && ['ref', 'item', 'key', 'child'].includes(edge.rel) && baseAddresses.has(edge.from)).map((edge) => edge.from),
  );
  const independent = independentSources(bundle, TARGET);
  if (!sameSet(fromIndex, independent)) {
    const missing = [...independent].filter((item) => !fromIndex.has(item));
    const extra = [...fromIndex].filter((item) => !independent.has(item));
    problems.push(`references to ${TARGET} do not match: missing ${missing.join(', ') || '-'}, extra ${extra.join(', ') || '-'}`);
  }
  console.log(`consistency: ${index.edges.length} edges, refs without a target: ${dangling.length}, sources of ${TARGET}: index ${fromIndex.size}, independent ${independent.size}`);
  return problems;
};
