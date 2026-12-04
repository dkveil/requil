import { useMemo, useState } from 'react';
import { titleFieldOf } from '@core/data';
import type { Bundle, EntityData, KindDef } from '@core/model';
import { useProjectActions } from '@entities/project';
import { uniqueSlug } from '@shared/lib/slugify';
import { arrangeCreateFields, ID_DRAFT_KEY, idEditorField } from '../model/create-fields';
import { buildEntityData, createDraft, type Draft, type DraftErrors, type DraftValue } from '../model/editor-draft';
import { buildEditorFields, type OptionLabel } from '../model/editor-fields';
import { errorMessage, type EditorFormModel, type SaveStatus } from '../model/editor-form-model';

type UseEntityCreateParams = {
  bundle: Bundle;
  kind: KindDef;
  stateKey: string;
  optionLabel: OptionLabel;
  preset: EntityData;
  onCreated: (id: string) => void;
};

const NO_CONFLICTS: Draft = {};

export const useEntityCreate = ({ bundle, kind, stateKey, optionLabel, preset, onCreated }: UseEntityCreateParams): EditorFormModel => {
  const { createEntity } = useProjectActions();
  const baseFields = useMemo(() => buildEditorFields({ bundle, kind, stateKey, optionLabel }), [bundle, kind, stateKey, optionLabel]);
  const [draft, setDraft] = useState<Draft>(() => ({ ...createDraft(baseFields, preset), [ID_DRAFT_KEY]: '' }));
  const [errors, setErrors] = useState<DraftErrors>({});
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [message, setMessage] = useState('');

  const titleKey = titleFieldOf(kind);
  const titleText = titleKey ? String(draft[titleKey] ?? '').trim() : '';
  const taken = new Set((bundle.entities[kind.id] ?? []).map((entity) => entity.id));
  const pinned = new Set([...Object.keys(preset), ...(titleKey ? [titleKey] : [])]);
  const { fields, moreFields } = arrangeCreateFields(baseFields, pinned, idEditorField(uniqueSlug(titleText || kind.id, taken)));

  const handleChange = (key: string, value: DraftValue) => setDraft((current) => ({ ...current, [key]: value }));

  const handleSave = async () => {
    const built = buildEntityData(baseFields, draft);
    setErrors(built.errors);
    if (Object.keys(built.errors).length) return;
    setStatus('saving');
    try {
      const requestedId = String(draft[ID_DRAFT_KEY] ?? '').trim();
      const id = await createEntity(kind.id, { ...(requestedId ? { id: requestedId } : {}), data: built.data });
      onCreated(id);
    } catch (error) {
      setStatus('error');
      setMessage(errorMessage(error));
    }
  };

  return { fields, moreFields, draft, conflicts: NO_CONFLICTS, isChangedOnDisk: false, errors, status, message, handleChange, handleSave };
};
