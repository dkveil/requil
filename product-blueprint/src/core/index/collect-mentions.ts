import { readStringList } from '@core/data';

import { compareText } from './compare-text';
import type { RawEdge } from './collect-edges';
import type { IndexNode, MentionSettings } from './index.types';
import type { NodeRegistry } from './node-registry';
import { proseTexts, stripWikilinks } from './prose';

export const ALIASES_KEY = 'aliases';

const COMPOUND_PATTERN = /[_\-\d]/;
const ESCAPE_PATTERN = /[.*+?^${}()|[\]\\]/g;
const WORD_CHARS = '\\p{L}\\p{N}_\\-';

type MentionTerms = { pattern: RegExp | null; targets: Map<string, string[]> };

const addTerm = (targets: Map<string, string[]>, term: string, address: string) => {
  const list = targets.get(term) ?? [];
  if (!list.includes(address)) list.push(address);
  targets.set(term, list);
};

export const buildMentionTerms = (nodes: IndexNode[], settings: MentionSettings): MentionTerms => {
  const targets = new Map<string, string[]>();
  for (const node of nodes.filter((item) => settings.kinds.includes(item.kind))) {
    if (!settings.compoundOnly || COMPOUND_PATTERN.test(node.id)) addTerm(targets, node.id, node.address);
    for (const alias of readStringList(node.data, ALIASES_KEY)) if (alias.trim()) addTerm(targets, alias.trim(), node.address);
  }
  const terms = [...targets.keys()].sort((left, right) => right.length - left.length || compareText(left, right));
  if (!terms.length) return { pattern: null, targets };
  const alternation = terms.map((term) => term.replace(ESCAPE_PATTERN, '\\$&')).join('|');
  return { pattern: new RegExp(`(?<![${WORD_CHARS}])(?:${alternation})(?![${WORD_CHARS}])`, 'gu'), targets };
};

export const nodeMentions = (registry: NodeRegistry, terms: MentionTerms, node: IndexNode): RawEdge[] => {
  const { pattern } = terms;
  if (!pattern) return [];
  const edges: RawEdge[] = [];
  for (const { path, text } of proseTexts(registry.bundle, node, true)) {
    for (const match of stripWikilinks(text).matchAll(pattern)) {
      for (const to of terms.targets.get(match[0]) ?? []) if (to !== node.address) edges.push({ from: node.address, path, rel: 'mention', to, node, local: [] });
    }
  }
  return edges;
};
