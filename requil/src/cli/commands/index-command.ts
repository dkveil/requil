import { loadIndexedProject, staleAgentDocs, writeIndexedDocs } from '@server/project-fs';

import type { ParsedArgs } from '../parse-args';

const STALE_LIST_LIMIT = 8;

export const runIndex = (parsed: ParsedArgs) => {
  const [dir] = parsed.positional;
  if (!dir) throw new Error('Użycie: index <katalog projektu> [--verify]');
  const indexed = loadIndexedProject(dir);
  if (parsed.flags.verify) {
    const stale = staleAgentDocs(indexed);
    if (!stale.length) {
      console.log(`Indeks aktualny (sha256:${indexed.fingerprint}).`);
      return 0;
    }
    const more = stale.length > STALE_LIST_LIMIT ? ` i jeszcze ${stale.length - STALE_LIST_LIMIT}` : '';
    console.log(`BŁĄD indeks nieaktualny (sha256:${indexed.fingerprint}): ${stale.slice(0, STALE_LIST_LIMIT).join(', ')}${more}. Uruchom: blueprint index ${dir} [index-stale]`);
    return 1;
  }
  const paths = writeIndexedDocs(indexed);
  console.log(`Indeks sha256:${indexed.fingerprint}: zapisano ${paths.files.length} plików, pozostałe bez zmian.`);
  return 0;
};
