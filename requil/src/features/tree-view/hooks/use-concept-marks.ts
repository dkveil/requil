import { useMemo } from 'react';
import { resolveConceptColors } from '@features/concepts';
import { buildConceptMarks, type ConceptMark } from '../model/concept-marks';
import type { TreeModel } from '../model/tree-model';

export const useConceptMarks = (model: TreeModel) => {
  const { concepts } = model.bundle;
  const marks = useMemo(() => buildConceptMarks(concepts, resolveConceptColors(concepts)), [concepts]);
  return useMemo(() => {
    const byId = new Map(model.everyNode.map((node) => [node.id, node]));
    return (id: string): ConceptMark | null => {
      const node = byId.get(id);
      const when = node ? model.conditionOf(node.data) : '';
      return (when && marks.get(when)) || null;
    };
  }, [model, marks]);
};
