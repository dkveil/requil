import type { ProjectIndex } from '../index.types';

export type TreeLine = { address: string; depth: number; summary: string; children: number };

const lineOf = (index: ProjectIndex, address: string, depth: number): TreeLine => ({
  address,
  depth,
  summary: index.byAddress.get(address)?.summary ?? '',
  children: index.treeByAddress.get(address)?.children.length ?? 0,
});

export const ancestorPath = (index: ProjectIndex, address: string): TreeLine[] => {
  const row = index.treeByAddress.get(address);
  if (!row) return [];
  return [...row.ancestors, address].map((item, depth) => lineOf(index, item, depth));
};

export const subtreeLines = (index: ProjectIndex, address: string, maxDepth: number): TreeLine[] => {
  const lines: TreeLine[] = [];
  const visit = (current: string, depth: number) => {
    lines.push(lineOf(index, current, depth));
    if (depth >= maxDepth) return;
    for (const child of index.treeByAddress.get(current)?.children ?? []) visit(child, depth + 1);
  };
  if (index.treeByAddress.has(address)) visit(address, 0);
  return lines;
};
