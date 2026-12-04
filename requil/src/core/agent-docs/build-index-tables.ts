import type { ProjectIndex } from '@core/index';

import { documentEntities, documentStatus, documentTargets } from './document-kinds';
import { tsvFile } from './tsv';

export const ANCESTOR_SEPARATOR = ' > ';

export const INDEX_TABLE_FILES = {
  entities: 'index/entities.tsv',
  edges: 'index/edges.tsv',
  tree: 'index/tree.tsv',
  impact: 'index/impact.tsv',
  docs: 'index/docs.tsv',
} as const;

export const INDEX_TABLE_COLUMNS = {
  entities: ['address', 'summary', 'state', 'condition'],
  edges: ['from', 'path', 'relation', 'to', 'condition'],
  tree: ['address', 'depth', 'ancestors'],
  impact: ['switch', 'area', 'target', 'text'],
  docs: ['address', 'status', 'targets'],
} as const;

export const buildIndexTables = (index: ProjectIndex): Record<string, string> => ({
  [INDEX_TABLE_FILES.entities]: tsvFile(
    [...INDEX_TABLE_COLUMNS.entities],
    index.entities.map((entity) => [entity.address, entity.summary, entity.state, entity.condition]),
  ),
  [INDEX_TABLE_FILES.edges]: tsvFile(
    [...INDEX_TABLE_COLUMNS.edges],
    index.edges.map((edge) => [edge.from, edge.path, edge.rel, edge.to, edge.condition]),
  ),
  [INDEX_TABLE_FILES.tree]: tsvFile(
    [...INDEX_TABLE_COLUMNS.tree],
    index.tree.map((row) => [row.address, row.depth, row.ancestors.join(ANCESTOR_SEPARATOR)]),
  ),
  [INDEX_TABLE_FILES.impact]: tsvFile(
    [...INDEX_TABLE_COLUMNS.impact],
    index.impact.map((row) => [row.switch, row.group, row.target, row.text]),
  ),
  [INDEX_TABLE_FILES.docs]: tsvFile(
    [...INDEX_TABLE_COLUMNS.docs],
    documentEntities(index.bundle, index).map((entity) => [entity.address, documentStatus(index.bundle, entity), documentTargets(index, entity.address)]),
  ),
});
