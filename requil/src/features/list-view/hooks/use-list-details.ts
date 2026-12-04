import { useCallback, useState } from 'react';
import type { Bundle } from '@core/model';
import { readPath } from '@core/data';
import { render } from '@core/template';
import { useProjectActions } from '@entities/project';
import { openWikiTarget } from '@features/details';
import type { ListViewConfig } from '@core/views';
import { titleOf } from '../model/display-value';
import type { ListRow } from '../model/list-rows';
import { useListRelations } from './use-list-relations';

type UseListDetailsParams = { bundle: Bundle; config: ListViewConfig; row: ListRow };

export const useListDetails = ({ bundle, config, row }: UseListDetailsParams) => {
  const [isEditing, setIsEditing] = useState(false);
  const { navigate } = useProjectActions();
  const { relations, actions: relationActions } = useListRelations(bundle, row.kind, row.id);
  const kind = bundle.kinds[row.kind] ?? null;
  const subtitle = config.subtitle ? render(config.subtitle, { bundle, scope: { value: row.data } }) : '';
  const evidence = readPath(row.data, config.common.evidence);
  const isEditable = config.editable && !!row.entity && !row.entity.origin && !row.addedBy;
  const optionLabel = useCallback(
    (targetKind: string, id: string, data: Record<string, unknown>) => titleOf({ bundle, title: config.title }, targetKind, id, data),
    [bundle, config.title],
  );
  const handleNavigate = (targetKind: string, id: string) => openWikiTarget(targetKind, id, (nextKind, nextId) => navigate({ kind: nextKind, id: nextId }));
  return { kind, subtitle, evidence, relations, relationActions, isEditable, isEditing, setIsEditing, optionLabel, handleNavigate };
};
