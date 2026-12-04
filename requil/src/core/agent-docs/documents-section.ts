import type { ProjectIndex } from '@core/index';
import type { Bundle, KindDef } from '@core/model';

import { INDEX_TABLE_FILES } from './build-index-tables';
import { documentEntities, documentKinds, documentStatus, statusFieldOf } from './document-kinds';
import { code } from './markdown-table';

const enumOrder = (kind: KindDef) => {
  const field = statusFieldOf(kind);
  const def = field ? kind.fields[field] : null;
  return def?.type === 'enum' ? def.values.map((value) => value.value) : [];
};

const statusCounts = (bundle: Bundle, index: ProjectIndex, kind: KindDef) => {
  const counts = new Map<string, number>();
  for (const entity of documentEntities(bundle, index).filter((candidate) => candidate.kind === kind.id)) {
    const status = documentStatus(bundle, entity);
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const order = enumOrder(kind);
  const rank = (status: string) => (order.includes(status) ? order.indexOf(status) : order.length);
  return [...counts.entries()].sort(([left], [right]) => rank(left) - rank(right));
};

const kindLine = (bundle: Bundle, index: ProjectIndex, kind: KindDef) => {
  const total = bundle.entities[kind.id]?.length ?? 0;
  const counts = statusFieldOf(kind) ? statusCounts(bundle, index, kind).map(([status, count]) => `${status} ${count}`) : [];
  return `- ${code(kind.id)} (${total})${counts.length ? `: ${counts.join(', ')}` : ''}`;
};

export const documentsSection = (bundle: Bundle, index: ProjectIndex) => {
  const kinds = documentKinds(bundle);
  if (!kinds.length) return '';
  const [first] = kinds;
  const field = first ? statusFieldOf(first) : null;
  const filter = first && field ? code(`requil list . ${first.id} --where ${field}=<value>`) : code(`requil list . ${first?.id ?? '<kind>'}`);
  return [
    `## Documents\n\n${kinds.map((kind) => kindLine(bundle, index, kind)).join('\n')}`,
    `Filter: ${filter}; what documents an entity, feature or stage: ${code(`requil refs . <address> --in --kind ${first?.id ?? '<kind>'}`)}; status and targets of all: ${code(INDEX_TABLE_FILES.docs)}.`,
  ].join('\n\n');
};
