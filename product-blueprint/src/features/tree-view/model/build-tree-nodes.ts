import type { Entity } from '@core/model';
import { readIds, readText } from './read-value';

export type TreeSource = { id: string; kind: string; data: Record<string, unknown>; entity?: Entity };

export type TreeNode = TreeSource & { children: TreeNode[] };

export type TreeLinks = { children?: string; parent?: string | string[] };

type LinkContext = { byId: Map<string, TreeNode>; childrenField: string; linked: Set<string>; trail: Set<string> };

const linkChildren = (context: LinkContext, node: TreeNode) => {
  if (context.linked.has(node.id)) return;
  context.linked.add(node.id);
  context.trail.add(node.id);
  for (const id of readIds(node.data, context.childrenField)) {
    const child = context.byId.get(id);
    if (!child || context.trail.has(id)) continue;
    node.children.push(child);
    linkChildren(context, child);
  }
  context.trail.delete(node.id);
};

const buildFromChildren = (byId: Map<string, TreeNode>, childrenField: string): TreeNode[] => {
  const nodes = [...byId.values()];
  const childIds = new Set(nodes.flatMap((node) => readIds(node.data, childrenField)));
  const roots = nodes.filter((node) => !childIds.has(node.id));
  const context: LinkContext = { byId, childrenField, linked: new Set(), trail: new Set() };
  for (const root of roots) linkChildren(context, root);
  return roots;
};

const markReached = (node: TreeNode, reached: Set<string>) => {
  if (reached.has(node.id)) return;
  reached.add(node.id);
  for (const child of node.children) markReached(child, reached);
};

const parentIdOf = (node: TreeNode, parentFields: string[]) => parentFields.map((field) => readText(node.data, field)).find(Boolean) ?? '';

const buildFromParent = (byId: Map<string, TreeNode>, parentFields: string[]): TreeNode[] => {
  const nodes = [...byId.values()];
  const parentOf = new Map<string, TreeNode>();
  for (const node of nodes) {
    const parent = byId.get(parentIdOf(node, parentFields));
    if (!parent || parent === node) continue;
    parent.children.push(node);
    parentOf.set(node.id, parent);
  }
  const roots = nodes.filter((node) => !parentOf.has(node.id));
  const reached = new Set<string>();
  for (const root of roots) markReached(root, reached);
  for (const node of nodes) {
    if (reached.has(node.id)) continue;
    const parent = parentOf.get(node.id);
    if (parent) parent.children = parent.children.filter((child) => child !== node);
    roots.push(node);
    markReached(node, reached);
  }
  return roots;
};

export const buildTreeNodes = (sources: TreeSource[], links: TreeLinks): TreeNode[] => {
  const byId = new Map<string, TreeNode>();
  for (const source of sources) if (!byId.has(source.id)) byId.set(source.id, { ...source, children: [] });
  if (links.children) return buildFromChildren(byId, links.children);
  if (links.parent) return buildFromParent(byId, [links.parent].flat());
  return [...byId.values()];
};
