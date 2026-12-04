import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { TOOL_ROOT } from '../support/paths.mjs';
import { readText } from './helpers.mjs';

const STRONG_RELATIONS = new Set(['ref', 'item', 'key', 'embed', 'when', 'unless', 'child', 'link']);

const rows = (text) =>
  (text ?? '')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split('\t'));

const base = (address) => address.split('#')[0];

export const indexExpectations = (dir) => {
  execFileSync(process.execPath, [join(TOOL_ROOT, 'bin/requil.mjs'), 'check', dir], { cwd: TOOL_ROOT, stdio: 'pipe' });
  const addresses = rows(readText(dir, 'index/entities.tsv')).map(([address]) => address);
  const known = new Set(addresses);
  const pairs = new Set(
    rows(readText(dir, 'index/edges.tsv')).flatMap(([from, , relation, to]) => {
      const source = base(from);
      const target = base(to);
      if (!STRONG_RELATIONS.has(relation) || source === target || !known.has(source) || !known.has(target)) return [];
      return [[source, target].sort().join(' ')];
    }),
  );
  return { addresses: [...addresses].sort(), edgeCount: pairs.size };
};
