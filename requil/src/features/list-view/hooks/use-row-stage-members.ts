import { useMemo } from 'react';
import { useBundle, useStageHighlight } from '@entities/project';
import { resolveConceptColors } from '@features/concepts';
import type { ListRow } from '../model/list-rows';
import { rowStageMembers } from '../model/row-stage-members';

export const useRowStageMembers = (rows: ListRow[]): ReadonlyMap<string, string> | null => {
  const bundle = useBundle();
  const highlight = useStageHighlight();
  return useMemo(() => {
    if (!bundle || !highlight) return null;
    const colors = resolveConceptColors(bundle.concepts);
    return rowStageMembers(bundle, rows, highlight, (conceptId) => colors.get(conceptId) ?? '');
  }, [bundle, highlight, rows]);
};
