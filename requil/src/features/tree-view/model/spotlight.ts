import type { TreeNode } from './build-tree-nodes';
import type { VisibleEntry } from './tree-structure';

export type Spotlight = ReadonlySet<string> | null;

type OutsideProps = { 'data-bp-out'?: '' };

export const SPOTLIGHT_FIT_SELECTOR = '.bp-diagram > :is(.bp-node,.bp-thumb,.bp-apps):not([data-bp-out]), .bp-tree > .bp-step:not([data-bp-out])';

export const SPOTLIGHT_MAX_ZOOM = 1.25;

export const collectSpotlight = (entries: VisibleEntry[], visibleChildren: (node: TreeNode) => TreeNode[], id: string): Spotlight => {
  const start = id ? entries.find((entry) => entry.node.id === id)?.node : null;
  if (!start) return null;
  const ids = new Set<string>();
  const collect = (node: TreeNode) => {
    if (ids.has(node.id)) return;
    ids.add(node.id);
    visibleChildren(node).forEach(collect);
  };
  collect(start);
  return ids;
};

export const outsideProps = (spot: Spotlight, ...ids: string[]): OutsideProps =>
  spot && ids.some((id) => !spot.has(id)) ? { 'data-bp-out': '' } : {};
