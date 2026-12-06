import { useMemo } from 'react';
import { featuresIn, type StageHighlight } from '@core/concepts';
import { useStageHighlight } from '@entities/project';
import { resolveConceptColors } from '@features/concepts';
import type { TreeModel } from '../model/tree-model';

export type PlanMarks = {
  isOn: boolean;
  dimUnbuilt: boolean;
  colorOf: (conceptId: string) => string;
  unbuilt: ReadonlySet<string> | null;
  stageLit: ReadonlyMap<string, string> | null;
};

type UsePlanMarksParams = { model: TreeModel | null; isOn: boolean; dimUnbuilt: boolean };

const NO_CONCEPTS: never[] = [];

const stageMembers = (model: TreeModel, highlight: StageHighlight, colors: Map<string, string>): ReadonlyMap<string, string> => {
  const field = model.bundle.conditions.when ?? '';
  return new Map(
    model.everyNode.flatMap((node): [string, string][] => {
      const conceptId = highlight.conceptOf({ plan: model.planOf(node), features: featuresIn(node.data, field) });
      return conceptId ? [[node.id, colors.get(conceptId) ?? '']] : [];
    }),
  );
};

export const usePlanMarks = ({ model, isOn, dimUnbuilt }: UsePlanMarksParams): PlanMarks => {
  const concepts = model?.bundle.concepts ?? NO_CONCEPTS;
  const highlight = useStageHighlight();
  const colors = useMemo(() => resolveConceptColors(concepts), [concepts]);
  const unbuilt = useMemo(() => (dimUnbuilt && model ? new Set(model.everyNode.filter((node) => !model.isBuilt(node)).map((node) => node.id)) : null), [dimUnbuilt, model]);
  const stageLit = useMemo(() => (highlight && model ? stageMembers(model, highlight, colors) : null), [highlight, model, colors]);
  return useMemo(() => ({ isOn, dimUnbuilt, colorOf: (conceptId: string) => colors.get(conceptId) ?? '', unbuilt, stageLit }), [isOn, dimUnbuilt, colors, unbuilt, stageLit]);
};
