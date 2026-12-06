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
  return (
    <Dialog title={title} titleId={TITLE_ID} className="bp-add-transition" onClose={onClose} onSubmit={form.handleSubmit}>
      {place.from && <p className="bp-dialog-lead">From “{model.indexLabel(place.from) || model.title(place.from)}”. Pick where it leads; a target without an anchor gets one.</p>}
      <input
        type="search"
        data-autofocus
        data-bp-field="target-search"
        aria-label="Search the screen map"
        aria-controls={LIST_ID}
        aria-activedescendant={form.active ? `${LIST_ID}-${form.active.id}` : undefined}
        placeholder="Search the screen map"
        value={form.query}
        onChange={(event) => form.setQuery(event.target.value)}
        onKeyDown={form.handleKeyDown}
      />
      <ul id={LIST_ID} className="bp-transition-targets" role="listbox" aria-label="Targets">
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
            <small>{target.anchor || 'gets an anchor'}</small>
          </li>
        ))}
        {!form.matches.length && <li className="bp-transition-empty">Nothing matches.</li>}
      </ul>
      <DialogError message={form.error} />
      <DialogActions submitLabel="Add transition" pendingLabel="Adding…" isPending={form.isPending} isDisabled={!form.active} onCancel={onClose} />
    </Dialog>
  );
};
