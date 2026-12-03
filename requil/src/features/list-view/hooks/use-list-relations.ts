import { useMemo } from 'react';

import type { Bundle } from '@core/model';
import { readDetailsConfig, type RelationsBlockConfig } from '@core/views';
import { useProjectActions, useProjectIndex, useSwitchEngine, useSwitchState } from '@entities/project';
import { buildRelationsBlock, decodeDetailsKey, type DetailsActions, type DetailsBlock } from '@features/details';

type RelationsModel = Extract<DetailsBlock, { type: 'relations' }>;

type UseListRelationsResult = { relations: RelationsModel | null; actions: DetailsActions };

const RELATIONS_BLOCK: RelationsBlockConfig = { type: 'relations', limit: 12, mentions: true };

export const useListRelations = (bundle: Bundle, kind: string, id: string): UseListRelationsResult => {
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const index = useProjectIndex();
  const { navigate } = useProjectActions();
  const config = useMemo(() => readDetailsConfig(bundle), [bundle]);

  const relations = useMemo(() => {
    if (!engine) return null;
    const [block] = buildRelationsBlock({ bundle, engine, switchState, config, index }, kind, id, RELATIONS_BLOCK);
    return block?.type === 'relations' ? block : null;
  }, [bundle, engine, switchState, config, index, kind, id]);

  const actions: DetailsActions = {
    onShowDetails: (key) => {
      const target = engine ? decodeDetailsKey(bundle, engine, key) : null;
      if (target && 'kind' in target) navigate({ kind: target.kind, id: target.id });
    },
    onGo: ({ view, kind: targetKind, id: targetId }) => navigate({ view, kind: targetKind, id: targetId }),
    onOpenEntity: (targetKind, targetId) => navigate({ kind: targetKind, id: targetId }),
    brokenLinkTitle: config.relations.broken,
  };

  return { relations, actions };
};
