import { countLabel } from '@core/data';
import { loadIndexedProject, staleAgentDocs, writeIndexedDocs } from '@server/project-fs';

import type { ParsedArgs } from '../parse-args';

const STALE_LIST_LIMIT = 8;

export const runIndex = (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error('Usage: index <project dir> [--verify]');
  const indexed = loadIndexedProject(dir);
  if (parsed.flags.verify) {
    const stale = staleAgentDocs(indexed);
    if (!stale.length) {
      console.log(`Index is up to date (sha256:${indexed.fingerprint}).`);
      return 0;
    }
    const more = stale.length > STALE_LIST_LIMIT ? ` and ${stale.length - STALE_LIST_LIMIT} more` : '';
    console.log(`ERROR the index is stale (sha256:${indexed.fingerprint}): ${stale.slice(0, STALE_LIST_LIMIT).join(', ')}${more}. Run: requil index ${dir} [index-stale]`);
    return 1;
  }
  const paths = writeIndexedDocs(indexed);
  console.log(`Index sha256:${indexed.fingerprint}: wrote ${countLabel(paths.files.length, 'file')}, the rest unchanged.`);
  return 0;
};
