import { useMemo, useState } from 'react';
import type { Bundle, Entity, KindDef } from '@core/model';
import { getPath } from '@core/format';
import { useProjectActions } from '@entities/project';
import { buildEntityPatch, type DraftErrors, type DraftValue } from '../model/editor-draft';
import { buildEditorFields, isForeignRef, type OptionLabel } from '../model/editor-fields';
import { errorMessage, type EditorFormModel, type SaveStatus } from '../model/editor-form-model';
import { editSession, openEditorSession, rebaseEditorSession } from '../model/editor-sync';

type UseEntityEditorParams = { bundle: Bundle; kind: KindDef; entity: Entity; stateKey: string; optionLabel: OptionLabel; onClose: () => void };

export const useEntityEditor = ({ bundle, kind, entity, stateKey, optionLabel, onClose }: UseEntityEditorParams): EditorFormModel => {
  const { patchEntity } = useProjectActions();
  const fields = useMemo(
    () =>
      buildEditorFields({ bundle, kind, stateKey, optionLabel }).map((field) =>
        isForeignRef(field, getPath(entity.data, field.key)) ? { ...field, control: 'readonly' as const } : field,
      ),
    [bundle, kind, stateKey, optionLabel, entity.data],
  );
  const [session, setSession] = useState(() => openEditorSession(fields, entity.data));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [message, setMessage] = useState('');

  if (session.data !== entity.data) setSession(rebaseEditorSession(session, fields, entity.data));

  const handleChange = (key: string, value: DraftValue) => setSession((current) => editSession(current, key, value));

  const handleSave = async () => {
    const built = buildEntityPatch({ fields, data: entity.data, initial: session.initial, draft: session.draft });
    setErrors(built.errors);
    if (Object.keys(built.errors).length) return;
    if (built.isEmpty) {
      onClose();
      return;
    }
    setStatus('saving');
    try {
      await patchEntity(kind.id, entity.id, built.patch);
      onClose();
    } catch (error) {
      setStatus('error');
      setMessage(errorMessage(error));
    }
  };

  return {
    fields,
    moreFields: [],
    draft: session.draft,
    conflicts: session.conflicts,
    isChangedOnDisk: session.isChangedOnDisk,
    errors,
    status,
    message,
    handleChange,
    handleSave,
  };
};
