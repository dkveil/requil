import { countLabel } from '@core/data';
import { lookupItem, showEntity } from '@core/index';

import { flagString, type ParsedArgs } from '../parse-args';
import { openQuery, reportError, resolveEntity } from '../query-context';
import { printText } from '../query-output';

const SECTION_SEPARATOR = ',';
const NODE_SEPARATOR = '\n\n';

export const runShow = (parsed: ParsedArgs) => {
  const context = openQuery(parsed, 'show <dir> <address> [--brief] [--sections a,b]');
  const resolved = resolveEntity(context);
  if (!resolved) return 1;
  const { indexed, paging } = context;
  const nodes = indexed.index.nodes.filter((candidate) => candidate.address === resolved.entity.address);
  const [first] = nodes;
  if (!first) return reportError(`No data for entity ${resolved.entity.address}.`, paging);
  if (resolved.item) {
    const lookup = lookupItem(indexed.index, resolved.entity, resolved.item);
    if (lookup.error != null) return reportError(lookup.error, paging, { suggestions: lookup.suggestions });
  }
  const sections = flagString(parsed, 'sections')?.split(SECTION_SEPARATOR).map((item) => item.trim()).filter(Boolean);
  const options = { brief: !!parsed.flags.brief, sections, item: resolved.item };
  const shown = resolved.item || sections?.length || parsed.flags.brief ? [first] : nodes;
  const results = shown.map((node) => showEntity(indexed.bundle, node, options));
  const failed = results.find((result) => 'error' in result);
  if (failed && 'error' in failed) return reportError(failed.error, paging);
  const texts = results.flatMap((result) => ('text' in result ? [result.text] : []));
  const head = shown.length > 1 ? [`${resolved.entity.address}: ${countLabel(shown.length, 'occurrence')} (the entity and its overlays, or several embeddings)`] : [];
  printText([...head, ...texts].join(NODE_SEPARATOR), paging);
  return 0;
};
