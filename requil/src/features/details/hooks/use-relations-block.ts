import { useMemo } from 'react';

import { readDetailsConfig, type RelationsBlockConfig } from '@core/views';
import { useBundle, useProjectIndex, useSwitchEngine, useSwitchState } from '@entities/project';

import { buildRelationsBlock } from '../model/build-relations-block';
import type { DetailsBlock } from '../model/details-model.types';

export type RelationsModel = Extract<DetailsBlock, { type: 'relations' }>;

const RELATIONS_BLOCK: RelationsBlockConfig = { type: 'relations', limit: 12, mentions: true };

export const useRelationsBlock = (kind: string, id: string): { relations: RelationsModel | null; brokenLinkTitle: string } => {
  const bundle = useBundle();
  const engine = useSwitchEngine();
  const switchState = useSwitchState();
  const index = useProjectIndex();
  const config = useMemo(() => (bundle ? readDetailsConfig(bundle) : null), [bundle]);
  const relations = useMemo(() => {
    if (!bundle || !engine || !config) return null;
    const [block] = buildRelationsBlock({ bundle, engine, switchState, config, index }, kind, id, RELATIONS_BLOCK);
    return block?.type === 'relations' ? block : null;
  }, [bundle, engine, switchState, config, index, kind, id]);
  return { relations, brokenLinkTitle: config?.relations.broken ?? '' };
};
