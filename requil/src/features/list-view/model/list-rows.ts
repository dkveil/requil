import { defAtPath, entityKey, kindObjectDef, linkFieldsOf, readPath, type LinkField } from '@core/data';
import type { Bundle, Entity, EntityData, FieldDef } from '@core/model';
import type { EffectiveItem, SwitchEngine, SwitchState } from '@core/switches';
import { render } from '@core/template';
import type { ListColumn, ListViewConfig } from '@core/views';
import { displayValue, type DisplayContext } from './display-value';

export type ListRow = {
  key: string;
  kind: string;
  id: string;
  data: EntityData;
  entity?: Entity;
  addedBy?: string;
  lists: Record<string, EffectiveItem[]>;
  title: string;
  cells: string[];
  links: LinkField[];
  state: string;
  search: string;
  filterValues: string[][];
};

type BuildRowsParams = { bundle: Bundle; engine: SwitchEngine; switchState: SwitchState; config: ListViewConfig };

export const fieldDef = (bundle: Bundle, kind: string, path: string): FieldDef | undefined => defAtPath(kindObjectDef(bundle, kind), path);

const cellText = (context: DisplayContext, column: ListColumn, kind: string, id: string, data: EntityData): string => {
  if (column.source === 'id') return id;
  if (column.source === 'kind') return context.bundle.kinds[kind]?.name ?? kind;
  if (column.template) return render(column.template, { bundle: context.bundle, scope: { value: data, def: kindObjectDef(context.bundle, kind) } });
  if (column.field) return displayValue(context, fieldDef(context.bundle, kind, column.field), readPath(data, column.field));
  return '';
};

const rawValues = (value: unknown): string[] => {
  if (value == null || value === '') return [];
  if (Array.isArray(value)) return value.flatMap(rawValues);
  return typeof value === 'object' ? [] : [String(value)];
};

export const buildRows = ({ bundle, engine, switchState, config }: BuildRowsParams): ListRow[] => {
  const context: DisplayContext = { bundle, title: config.title };
  return config.kinds.flatMap((kind) =>
    engine
      .effective(switchState, kind)
      .filter((item) => engine.isOn(switchState, item.data))
      .map((item) => {
        const cells = config.columns.map((column) => cellText(context, column, kind, item.id, item.data));
        const state = readPath(item.data, config.common.state);
        return {
          key: entityKey(kind, item.id),
          kind,
          id: item.id,
          data: item.data,
          entity: item.entity,
          addedBy: item.addedBy,
          lists: item.lists,
          title: cellText(context, { label: '', template: config.title, mono: false, wide: false }, kind, item.id, item.data) || item.id,
          cells,
          links: linkFieldsOf(bundle.kinds[kind], item.data),
          state: typeof state === 'string' ? state : '',
          search: [item.id, ...cells].join(' ').toLocaleLowerCase(),
          filterValues: config.filters.map((filter) => rawValues(readPath(item.data, filter.field))),
        };
      }),
  );
};
