import type { Bundle, EntityData, KindDef } from '@core/model';
import { useEntityCreate } from '../hooks/use-entity-create';
import type { OptionLabel } from '../model/editor-fields';
import { EditorForm } from './editor-form';
import { idLabel } from './entity-editor';
import '../entity-editor.css';

type EntityCreateFormProps = {
  bundle: Bundle;
  kind: KindDef;
  stateKey: string;
  preset: EntityData;
  optionLabel?: OptionLabel;
  onCreated: (id: string) => void;
  onCancel: () => void;
};

export const EntityCreateForm = ({ bundle, kind, stateKey, preset, optionLabel = idLabel, onCreated, onCancel }: EntityCreateFormProps) => {
  const form = useEntityCreate({ bundle, kind, stateKey, optionLabel, preset, onCreated });
  return <EditorForm form={form} kindId={kind.id} entityId="" submitLabel="Create" pendingLabel="Creating…" onCancel={onCancel} />;
};
