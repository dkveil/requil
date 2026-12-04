import { useMemo } from 'react';
import { resolveConceptColors } from '@features/concepts';
import type { TreeModel } from '../model/tree-model';

export type PlanMarks = {
  isOn: boolean;
  dimUnbuilt: boolean;
  colorOf: (conceptId: string) => string;
  unbuilt: ReadonlySet<string> | null;
};

type UsePlanMarksParams = { model: TreeModel | null; isOn: boolean; dimUnbuilt: boolean };

const NO_CONCEPTS: never[] = [];

export const usePlanMarks = ({ model, isOn, dimUnbuilt }: UsePlanMarksParams): PlanMarks => {
  const concepts = model?.bundle.concepts ?? NO_CONCEPTS;
  const colors = useMemo(() => resolveConceptColors(concepts), [concepts]);
  const unbuilt = useMemo(() => (dimUnbuilt && model ? new Set(model.everyNode.filter((node) => !model.isBuilt(node)).map((node) => node.id)) : null), [dimUnbuilt, model]);
  return useMemo(() => ({ isOn, dimUnbuilt, colorOf: (conceptId: string) => colors.get(conceptId) ?? '', unbuilt }), [isOn, dimUnbuilt, colors, unbuilt]);
};
