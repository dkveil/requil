import { lookupAddress, type IndexEntity } from '@core/index';
import { loadIndexedProject, type IndexedProject } from '@server/project-fs';

import type { ParsedArgs } from './parse-args';
import { printJson, readPaging, type Paging } from './query-output';

export type QueryContext = { indexed: IndexedProject; target: string; paging: Paging };

export const openQuery = (parsed: ParsedArgs, usage: string): QueryContext => {
  const [dir, target] = parsed.positional;
  if (!dir || !target) throw new Error(`Użycie: ${usage}`);
  return { indexed: loadIndexedProject(dir), target, paging: readPaging(parsed) };
};

export const reportError = (message: string, paging: Paging, extra: Record<string, unknown> = {}) => {
  if (paging.json) printJson({ error: message, ...extra });
  else console.error(message);
  return 1;
};

export type ResolvedEntity = { entity: IndexEntity; item: string | null };

export const resolveEntity = ({ indexed, target, paging }: QueryContext): ResolvedEntity | null => {
  const lookup = lookupAddress(indexed.index, target);
  if ('entity' in lookup) return lookup;
  reportError(lookup.error, paging, { suggestions: lookup.suggestions });
  return null;
};
