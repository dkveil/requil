import type { TreeViewConfig } from '@core/views/tree-view.schema';
import type { TreeNode } from './build-tree-nodes';
import { joinPaths, type JoinedGraph } from './joined-links';
import { liftRoots } from './lift-roots';
import type { TreeTexts } from './tree-texts';

export type VisibleEntry = { node: TreeNode; parent: TreeNode | null };

type TreeStructureParams = {
  config: TreeViewConfig;
  texts: TreeTexts;
  roots: TreeNode[];
  isOn: (item: unknown) => boolean;
  switchValues: Record<string, boolean>;
  hidden?: ReadonlySet<string>;
  isJoined?: boolean;
  isKept?: (node: TreeNode) => boolean;
  isPresent?: (node: TreeNode) => boolean;
  isPlanKept?: (node: TreeNode) => boolean;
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

const KEEP_ALL = () => true;

export const createTreeStructure = ({ config, texts, roots, isOn, switchValues, hidden = NOTHING_HIDDEN, isJoined = false, isKept = KEEP_ALL, isPresent, isPlanKept }: TreeStructureParams) => {
  const everyNode = collectEvery(roots);
  const isNodeOn = isPresent ?? ((node: TreeNode) => isOn(node.data));
  const isIncluded = (node: TreeNode) => isNodeOn(node) && isKept(node);
  const { shownRoots, lifted } = liftRoots({ roots, isNodeOn, isKept, isPlanKept });
  const shownChildren = (node: TreeNode) => node.children.filter(isIncluded);
  const isHidden = (node: TreeNode) => hidden.has(node.id);
  const allRoots = shownRoots.filter((root) => !isHidden(root));
  const unhiddenChildren = (node: TreeNode) => shownChildren(node).filter((child) => !isHidden(child));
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

  const graph: JoinedGraph | null =
    isJoined && config.anchors?.goto
      ? joinPaths({
          roots: allRoots,
          childrenOf: unhiddenChildren,
          isRef,
          targetAnchorOf: (node) => resolveAnchor(texts.gotoOf(node)),
          anchorOf: texts.anchorOf,
        })
      : null;

  const visibleChildren = graph ? (node: TreeNode) => unhiddenChildren(node).filter((child) => !graph.joined.has(child.id)) : unhiddenChildren;

  const visibleNodes = () => {
    const entries: VisibleEntry[] = [];
    const collect = (node: TreeNode, parent: TreeNode | null) => {
      entries.push({ node, parent });
      for (const child of visibleChildren(node)) collect(child, node);
    };
    for (const root of allRoots) collect(root, null);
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
    isLifted: (node: TreeNode) => lifted.has(node.id),
    shownChildren,
    allRoots,
    visibleChildren,
    ancestorsOf,
    isRef,
    resolveAnchor,
    visibleNodes,
    isShown,
    anchorName,
    graph,
  };
};
