import type { Draft, DraftErrors, DraftValue } from './editor-draft';
import type { EditorField } from './editor-fields';

export type SaveStatus = 'idle' | 'saving' | 'error';

export type EditorFormModel = {
  fields: EditorField[];
  moreFields: EditorField[];
  draft: Draft;
  conflicts: Draft;
  isChangedOnDisk: boolean;
  errors: DraftErrors;
  status: SaveStatus;
  message: string;
  handleChange: (key: string, value: DraftValue) => void;
  handleSave: () => Promise<void>;
};

export const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));
