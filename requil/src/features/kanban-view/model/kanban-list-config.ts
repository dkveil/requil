import { ListViewConfigSchema, type KanbanViewConfig, type ListViewConfig } from '@core/views';

const TITLE_COLUMN_LABEL = 'Title';
const META_COLUMN_LABEL = 'Meta';

export const kanbanListConfig = (config: KanbanViewConfig): ListViewConfig => {
  const { card, labels } = config;
  return ListViewConfigSchema.parse({
    kinds: [config.kind],
    title: card.title,
    columns: [
      { label: TITLE_COLUMN_LABEL, template: card.title },
      ...card.fields.map((field) => ({ label: field, field })),
      ...(card.meta ? [{ label: META_COLUMN_LABEL, template: card.meta }] : []),
    ],
    filters: config.filters,
    stateFilter: config.stateFilter,
    editable: false,
    common: config.common,
    labels: { search: labels.search, all: labels.all, none: labels.none, state: labels.state, count: labels.count },
  });
};
