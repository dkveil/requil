import { fillLabel } from '@core/views';
import { Dialog, DialogActions, DialogError } from '@shared/components';
import { cn } from '@shared/lib/cn';
import { useAddTransition } from '../hooks/use-add-transition';
import type { StepPlace } from '../model/step-places';
import { useTreeViewContext } from './tree-view-context';
import '../tree-dialogs.css';

type AddTransitionDialogProps = { place: StepPlace; title: string; onCreated: (kind: string, id: string) => void; onClose: () => void };

const TITLE_ID = 'bp-add-transition-title';
const LIST_ID = 'bp-transition-targets';

export const AddTransitionDialog = ({ place, title, onCreated, onClose }: AddTransitionDialogProps) => {
  const { model } = useTreeViewContext();
  const form = useAddTransition({ model, place, onCreated });
  const texts = model.config.labels.transitionDialog;
  return (
    <Dialog title={title} titleId={TITLE_ID} className="bp-add-transition" onClose={onClose} onSubmit={form.handleSubmit}>
      {place.from && <p className="bp-dialog-lead">{fillLabel(texts.lead, { label: model.indexLabel(place.from) || model.title(place.from) })}</p>}
      <input
        type="search"
        data-autofocus
        data-bp-field="target-search"
        aria-label={texts.search}
        aria-controls={LIST_ID}
        aria-activedescendant={form.active ? `${LIST_ID}-${form.active.id}` : undefined}
        placeholder={texts.search}
        value={form.query}
        onChange={(event) => form.setQuery(event.target.value)}
        onKeyDown={form.handleKeyDown}
      />
      <ul id={LIST_ID} className="bp-transition-targets" role="listbox" aria-label={texts.targets}>
        {form.matches.map((target) => (
          <li
            key={target.id}
            id={`${LIST_ID}-${target.id}`}
            role="option"
            aria-selected={form.active?.id === target.id}
            data-bp-target={target.id}
            className={cn(form.active?.id === target.id && 'bp-active')}
            onClick={() => form.choose(target.id)}
          >
            <span>{target.label}</span>
            <small>{target.anchor || texts.getsAnchor}</small>
          </li>
        ))}
        {!form.matches.length && <li className="bp-transition-empty">{texts.empty}</li>}
      </ul>
      <DialogError message={form.error} />
      <DialogActions submitLabel={texts.submit} pendingLabel={texts.pending} cancelLabel={texts.cancel} isPending={form.isPending} isDisabled={!form.active} onCancel={onClose} />
    </Dialog>
  );
};
