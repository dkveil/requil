import type { TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import type { TreeTexts } from './tree-texts';

export type VisibleEntry = { node: TreeNode; parent: TreeNode | null };

type TreeStructureParams = {
  config: TreeViewConfig;
  texts: TreeTexts;
  roots: TreeNode[];
  isOn: (item: unknown) => boolean;
  switchValues: Record<string, boolean>;
  hidden?: ReadonlySet<string>;
};

export type TreeStructure = ReturnType<typeof createTreeStructure>;

const collectEvery = (roots: TreeNode[]) => {
  const nodes: TreeNode[] = [];
  const seen = new Set<string>();
  const collect = (node: TreeNode) => {
    if (seen.has(node.id)) return;
    seen.add(node.id);
    nodes.push(node);
    for (const child of node.children) collect(child);
  };
  for (const root of roots) collect(root);
  return nodes;
};

const NOTHING_HIDDEN: ReadonlySet<string> = new Set();

const collectParents = (roots: TreeNode[], childrenOf: (node: TreeNode) => TreeNode[]) => {
  const parents = new Map<string, string>();
  const collect = (node: TreeNode) => {
    for (const child of childrenOf(node)) {
      if (parents.has(child.id)) continue;
      parents.set(child.id, node.id);
      collect(child);
    }
  };
  for (const root of roots) collect(root);
  return parents;
};

export const createTreeStructure = ({ config, texts, roots, isOn, switchValues, hidden = NOTHING_HIDDEN }: TreeStructureParams) => {
  const everyNode = collectEvery(roots);
  const shownRoots = roots.filter((root) => isOn(root.data));
  const shownChildren = (node: TreeNode) => node.children.filter((child) => isOn(child.data));
  const isHidden = (node: TreeNode) => hidden.has(node.id);
  const allRoots = shownRoots.filter((root) => !isHidden(root));
  const visibleChildren = (node: TreeNode) => shownChildren(node).filter((child) => !isHidden(child));
  const parents = collectParents(shownRoots, shownChildren);
  const ancestorsOf = (id: string): string[] => {
    const ancestors: string[] = [];
    for (let parent = parents.get(id); parent && !ancestors.includes(parent); parent = parents.get(parent)) ancestors.push(parent);
    return ancestors;
  };
  const isRef = (node: TreeNode) => !!texts.gotoOf(node);
  const aliases = config.anchors?.aliases ?? [];

  const resolveAnchor = (anchor: string) => {
    const alias = aliases.find((item) => item.anchor === anchor);
    if (!alias) return anchor;
    return switchValues[alias.switch] ? alias.on : alias.off;
  };

  const findAnchor = (target: string): TreeNode | null => {
    const anchor = resolveAnchor(target);
    if (!anchor) return null;
    const search = (node: TreeNode): TreeNode | undefined =>
      texts.anchorOf(node) === anchor ? node : visibleChildren(node).map(search).find(Boolean);
    return allRoots.map(search).find(Boolean) ?? null;
  };

  const visibleRoots = (focus: string) => {
    const focused = focus ? findAnchor(focus) : null;
    return focused ? [focused] : allRoots;
  };

  const visibleNodes = (focus: string) => {
    const entries: VisibleEntry[] = [];
    const collect = (node: TreeNode, parent: TreeNode | null) => {
      entries.push({ node, parent });
      for (const child of visibleChildren(node)) collect(child, node);
    };
    for (const root of visibleRoots(focus)) collect(root, null);
    return entries;
  };

  const isShown = (id: string) => {
    const search = (node: TreeNode): boolean => node.id === id || visibleChildren(node).some(search);
    return allRoots.some(search);
  };

  const anchorName = (anchor: string) => {
    const resolved = resolveAnchor(anchor);
    const node = everyNode.find((item) => texts.anchorOf(item) === resolved);
    if (!node) return anchor;
    return texts.indexLabel(node) || texts.title(node) || anchor;
  };

  return {
    everyNode,
    shownRoots,
    shownChildren,
    allRoots,
    visibleChildren,
    ancestorsOf,
    isRef,
    resolveAnchor,
    findAnchor,
    visibleRoots,
    visibleNodes,
    isShown,
    anchorName,
  };
};
