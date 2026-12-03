import type { EntityData } from '@core/model';
import { createDraft, type Draft } from './editor-draft';
import type { EditorField } from './editor-fields';

export type EditorSession = { data: EntityData; initial: Draft; draft: Draft; conflicts: Draft; isChangedOnDisk: boolean };

export const openEditorSession = (fields: EditorField[], data: EntityData): EditorSession => {
  const initial = createDraft(fields, data);
  return { data, initial, draft: initial, conflicts: {}, isChangedOnDisk: false };
};

export const editSession = (session: EditorSession, key: string, value: Draft[string]): EditorSession => ({
  ...session,
  draft: { ...session.draft, [key]: value },
});

export const rebaseEditorSession = (session: EditorSession, fields: EditorField[], data: EntityData): EditorSession => {
  const incoming = createDraft(fields, data);
  const draft: Draft = { ...session.draft };
  const conflicts: Draft = { ...session.conflicts };
  let isChanged = false;
  for (const field of fields) {
    const { key } = field;
    const before = session.initial[key] ?? '';
    const next = incoming[key] ?? '';
    if (next === before) continue;
    isChanged = true;
    const mine = session.draft[key] ?? '';
    if (mine === before) {
      draft[key] = next;
      continue;
    }
    if (mine === next) {
      delete conflicts[key];
      continue;
    }
    conflicts[key] = next;
  }
  return { data, initial: incoming, draft, conflicts, isChangedOnDisk: session.isChangedOnDisk || isChanged };
};
