import type { TreeNode } from './build-tree-nodes';
import type { VisibleEntry } from './tree-structure';

export type Spotlight = ReadonlySet<string> | null;

export type FocusArea = { lit: ReadonlySet<string>; exits: ReadonlySet<string> };

type OutsideProps = { 'data-bp-out'?: '' };

type FocusParams = {
  entries: VisibleEntry[];
  visibleChildren: (node: TreeNode) => TreeNode[];
  id: string;
  isBoundary?: (node: TreeNode) => boolean;
  linkTargets?: (node: TreeNode) => TreeNode[];
};

export const SPOTLIGHT_FIT_SELECTOR = '.bp-diagram > :is(.bp-node,.bp-thumb,.bp-apps):not([data-bp-out]), .bp-tree > .bp-step:not([data-bp-out])';

export const SPOTLIGHT_MAX_ZOOM = 1.25;

const NEVER = () => false;

const NO_TARGETS = (): TreeNode[] => [];

export const collectFocus = ({ entries, visibleChildren, id, isBoundary = NEVER, linkTargets = NO_TARGETS }: FocusParams): FocusArea | null => {
  const start = id ? entries.find((entry) => entry.node.id === id)?.node : null;
  if (!start) return null;
  const inside = new Set<string>();
  const exits = new Set<string>();
  const insideNodes: TreeNode[] = [];
  const collect = (node: TreeNode) => {
    if (inside.has(node.id)) return;
    inside.add(node.id);
    insideNodes.push(node);
    for (const child of visibleChildren(node)) {
      if (isBoundary(child)) exits.add(child.id);
      else collect(child);
    }
  };
  collect(start);
  for (const node of insideNodes) for (const target of linkTargets(node)) if (!inside.has(target.id)) exits.add(target.id);
  return { lit: new Set([...inside, ...exits]), exits };
};

export const outsideProps = (spot: Spotlight, ...ids: string[]): OutsideProps =>
  spot && ids.some((id) => !spot.has(id)) ? { 'data-bp-out': '' } : {};
