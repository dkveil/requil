import type { Bundle, Entity, KindDef } from '@core/model';
import { useEntityEditor } from '../hooks/use-entity-editor';
import type { OptionLabel } from '../model/editor-fields';
import { EditorForm } from './editor-form';
import '../entity-editor.css';

type EntityEditorProps = {
  bundle: Bundle;
  kind: KindDef;
  entity: Entity;
  stateKey: string;
  optionLabel?: OptionLabel;
  onClose: () => void;
};

export const idLabel: OptionLabel = (_kind, id) => id;

export const EntityEditor = ({ bundle, kind, entity, stateKey, optionLabel = idLabel, onClose }: EntityEditorProps) => {
  const form = useEntityEditor({ bundle, kind, entity, stateKey, optionLabel, onClose });
  return <EditorForm form={form} kindId={kind.id} entityId={entity.id} submitLabel="Save" pendingLabel="Saving…" onCancel={onClose} />;
};
