import { buildProjectIndex, type IndexSettings, type ProjectIndex } from '@core/index';
import type { Bundle } from '@core/model';

import { buildFormatDoc } from './build-format-doc';
import { buildIndexDoc } from './build-index-doc';
import { buildIndexTables, INDEX_TABLE_FILES } from './build-index-tables';
import { buildKindFormat, kindFormatFile } from './build-kind-format';
import { documentEntities } from './document-kinds';
import { approxTokens } from './tsv';

export const INDEX_DOC_FILE = 'INDEX.md';
export const FORMAT_DOC_FILE = 'FORMAT.md';
export const INDEX_DIR = 'index';
export const KIND_FORMAT_PATTERN = 'index/format/<kind>.md';

export type AgentFilesInput = { bundle: Bundle; settings: IndexSettings; fingerprint: string; index?: ProjectIndex; toolPath?: string | null };

const optionalTables = (index: ProjectIndex) => {
  const tables = buildIndexTables(index);
  if (!index.switchKind) delete tables[INDEX_TABLE_FILES.impact];
  if (!index.tree.length) delete tables[INDEX_TABLE_FILES.tree];
  if (!documentEntities(index.bundle, index).length) delete tables[INDEX_TABLE_FILES.docs];
  return tables;
};

const kindFormats = (bundle: Bundle) =>
  Object.fromEntries(Object.values(bundle.kinds).map((kind) => [kindFormatFile(kind.id), buildKindFormat(bundle, kind)]));

const fileTokensOf = (files: Record<string, string>, kindFiles: Record<string, string>) => {
  const tokens = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, approxTokens(text)]));
  const kindTokens = Object.values(kindFiles).map(approxTokens);
  if (kindTokens.length) tokens[KIND_FORMAT_PATTERN] = Math.max(...kindTokens);
  return tokens;
};

export const buildAgentFiles = ({ bundle, settings, fingerprint, index = buildProjectIndex(bundle, settings), toolPath = null }: AgentFilesInput): Record<string, string> => {
  const tables = optionalTables(index);
  const kindFiles = kindFormats(bundle);
  const format = buildFormatDoc(bundle, settings);
  const fileTokens = fileTokensOf({ ...tables, [FORMAT_DOC_FILE]: format }, kindFiles);
  const indexDoc = buildIndexDoc({ bundle, index, fingerprint, fileTokens, toolPath });
  return { [INDEX_DOC_FILE]: indexDoc, [FORMAT_DOC_FILE]: format, ...tables, ...kindFiles };
};
