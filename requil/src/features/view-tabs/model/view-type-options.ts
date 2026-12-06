import type { Bundle, StarterViewType } from '@core/model';
import { parentFieldsOf } from '@core/views';

export type ViewTypeNeeds = 'kinds' | 'kind' | 'source' | 'none';

export type ViewTypeOption = {
  type: StarterViewType;
  label: string;
  description: string;
  needs: ViewTypeNeeds;
  unavailable: string | null;
};

const OPTIONS = [
  { type: 'graph', label: 'Board', description: 'Cards on a canvas, linked by their references.', needs: 'kinds' },
  { type: 'tree', label: 'Tree', description: 'A hierarchy that follows parent references, like a plan or a flow.', needs: 'kinds' },
  { type: 'list', label: 'List', description: 'A table with search, filters and details.', needs: 'kinds' },
  { type: 'kanban', label: 'Status board', description: 'Columns by status; drag a card to change it.', needs: 'kind' },
  { type: 'links', label: 'Link graph', description: 'Every entity as a dot, linked by its references. No setup needed.', needs: 'none' },
  { type: 'stages', label: 'Stages', description: 'The stages of each concept as documentation: notes, scope and briefs. No setup needed.', needs: 'none' },
  { type: 'doc', label: 'Document', description: 'A page generated from one entity and its lists.', needs: 'source' },
  { type: 'html', label: 'HTML page', description: 'A free-form page. Your agent can write any HTML into it.', needs: 'none' },
] as const satisfies readonly Omit<ViewTypeOption, 'unavailable'>[];

export const viewTypeOptions = (bundle: Bundle): ViewTypeOption[] => {
  const kinds = Object.values(bundle.kinds);
  const hasEntities = Object.values(bundle.entities).some((entities) => entities.length);
  const unavailableOf = (type: StarterViewType) => {
    if (type === 'html') return null;
    if (type === 'stages') return bundle.concepts.length ? null : 'Needs a concept first.';
    if (type === 'links') return kinds.length || bundle.concepts.length ? null : 'Add an entity kind first.';
    if (!kinds.length) return 'Add an entity kind first.';
    if (type === 'tree' && !parentFieldsOf(kinds).length) return 'Needs a kind with a parent reference.';
    if (type === 'doc' && !hasEntities) return 'Needs at least one entity.';
    return null;
  };
  return OPTIONS.map((option) => ({ ...option, unavailable: unavailableOf(option.type) }));
};

export const viewFilePath = (viewId: string) => `views/${viewId}.yaml`;

export const viewTypeLabel = (type: string) => OPTIONS.find((option) => option.type === type)?.label ?? type;
