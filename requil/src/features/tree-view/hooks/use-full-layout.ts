import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { TreeNode } from '../model/build-tree-nodes';
import { layoutFull, type FullTreeLayout } from '../model/layout-full';
import type { TreeModel } from '../model/tree-model';

type UseFullLayoutParams = {
  isFull: boolean;
  treeRef: RefObject<HTMLDivElement | null>;
  model: TreeModel | null;
  roots: TreeNode[];
};

type UseFullLayoutResult = { layout: FullTreeLayout | null; settledRef: RefObject<boolean> };

const cardSelector = (id: string) => `:scope > [data-node="${CSS.escape(id)}"]`;

export const useFullLayout = ({ isFull, treeRef, model, roots }: UseFullLayoutParams): UseFullLayoutResult => {
  const [layout, setLayout] = useState<FullTreeLayout | null>(null);
  const settledRef = useRef(true);

  useLayoutEffect(() => {
    settledRef.current = true;
    const tree = treeRef.current;
    const [firstRoot] = roots;
    if (!isFull || !model || !tree || !firstRoot) return;
    const cardOf = (node: TreeNode) => tree.querySelector<HTMLElement>(cardSelector(node.id));
    if (!cardOf(firstRoot)?.offsetHeight) return;
    const { graph } = model;
    const next = layoutFull({
      roots,
      visibleChildren: model.visibleChildren,
      heightOf: (node) => cardOf(node)?.offsetHeight ?? 0,
      isRef: model.isRef,
      groupIdOf: model.groupIdOf,
      colorOf: model.nodeColor,
      edgeLabelOf: model.edgeLabel,
      headingOf: model.heading,
      layout: model.config.full,
      columnOf: graph?.columnOf,
      links: graph?.links,
    });
    if (layout?.signature === next.signature) return;
    settledRef.current = false;
    setLayout(next);
  }, [isFull, treeRef, model, roots, layout]);

  return { layout: isFull ? layout : null, settledRef };
};
