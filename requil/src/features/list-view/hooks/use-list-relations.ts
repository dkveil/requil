import type { Bundle } from '@core/model';
import { useProjectActions, useSwitchEngine } from '@entities/project';
import { decodeDetailsKey, type DetailsActions, openWikiTarget, type RelationsModel, useRelationsBlock } from '@features/details';

type UseListRelationsResult = { relations: RelationsModel | null; actions: DetailsActions };

export const useListRelations = (bundle: Bundle, kind: string, id: string): UseListRelationsResult => {
  const engine = useSwitchEngine();
  const { navigate } = useProjectActions();
  const { relations, brokenLinkTitle } = useRelationsBlock(kind, id);
  const goTo = (targetKind: string, targetId: string) => openWikiTarget(targetKind, targetId, (nextKind, nextId) => navigate({ kind: nextKind, id: nextId }));

  const actions: DetailsActions = {
    onShowDetails: (key) => {
      const target = engine ? decodeDetailsKey(bundle, engine, key) : null;
      if (target && 'kind' in target) goTo(target.kind, target.id);
    },
    onGo: ({ view, kind: targetKind, id: targetId }) => navigate({ view, kind: targetKind, id: targetId }),
    onOpenEntity: goTo,
    brokenLinkTitle,
  };

  return { relations, actions };
};
