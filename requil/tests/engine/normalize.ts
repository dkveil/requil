import type { EffectiveEntity, PanelModel, SwitchEngine, SwitchState } from '@core/switches';
import type { SwitchImpact } from '@core/impact';

type Json = Record<string, unknown>;

const OVERLAY_KEYS = ['feature', 'removedBy'];

const omit = (value: Json, keys: string[]): Json => Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));

const orUndefined = (value: unknown) => (value ? value : undefined);

export const stableJson = (value: unknown): string =>
  JSON.stringify(value, (_key, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(Object.entries(item as Json).sort(([left], [right]) => left.localeCompare(right)))
      : item,
  );

export const oracleTables = (tables: Json[]) =>
  tables.map((table) => ({
    id: table.id,
    addedBy: table.feature,
    summary: table.summary,
    x: table.x,
    y: table.y,
    fields: (table.fields as Json[]).map((field) => ({ value: omit(field, OVERLAY_KEYS), by: field.feature, removedBy: field.removedBy })),
    constraints: (table.constraints as Json[]).map((item) => ({ value: item.text, by: item.feature })),
    footnotes: ((table.footnotes as (string | Json)[] | undefined) ?? []).map((item) =>
      typeof item === 'string' ? { value: item } : { value: item.text, by: item.feature },
    ),
  }));

const items = (entity: EffectiveEntity, list: string, withRemoved = false) =>
  (entity.lists[list] ?? []).map((item) => (withRemoved ? { value: item.value, by: item.by, removedBy: item.removedBy } : { value: item.value, by: item.by }));

export const engineTables = (tables: EffectiveEntity[]) =>
  tables.map((table) => ({
    id: table.id,
    addedBy: table.addedBy,
    summary: table.data.summary,
    x: table.data.x,
    y: table.data.y,
    fields: items(table, 'fields', true),
    constraints: items(table, 'constraints'),
    footnotes: items(table, 'footnotes'),
  }));

export const oracleExternals = (externals: Json[]) =>
  externals.map((external) => ({
    id: external.id,
    name: external.name,
    x: external.x,
    y: external.y,
    areas: (external.areas as Json[]).map((area) => ({ value: area.text, by: orUndefined(area.feature) })),
    links: (external.links as Json[]).map((link) => ({ value: omit(link, ['feature']), by: orUndefined(link.feature) })),
  }));

export const engineExternals = (externals: EffectiveEntity[]) =>
  externals.map((external) => ({
    id: external.id,
    name: external.data.name,
    x: external.data.x,
    y: external.data.y,
    areas: items(external, 'areas'),
    links: items(external, 'links'),
  }));

const IMPACT_GROUPS = ['flows', 'database', 'requests'];
const EXTERNAL_PREFIX = 'ext:';

const oracleTarget = (line: Json) => {
  if (typeof line.node === 'string') return { kind: 'step', id: line.node };
  if (typeof line.table !== 'string') return undefined;
  return line.table.startsWith(EXTERNAL_PREFIX)
    ? { kind: 'external', id: line.table.slice(EXTERNAL_PREFIX.length) }
    : { kind: 'table', id: line.table };
};

export const oracleImpact = (impact: Record<string, Json[]>) =>
  IMPACT_GROUPS.map((group) => ({ id: group, lines: (impact[group] ?? []).map((line) => ({ text: line.text, target: oracleTarget(line) })) }));

export const engineImpact = (impact: SwitchImpact) =>
  impact.groups.map((group) => ({ id: group.id, lines: group.lines.map((line) => ({ text: line.text, target: line.target })) }));

export const enginePanel = (panel: PanelModel) =>
  panel.groups.map((group) => ({
    name: group.name,
    counter: group.counter,
    rows: group.rows.map((row) =>
      row.type === 'switch'
        ? { type: 'switch', id: row.id, name: row.name, on: row.on, cost: row.cost, open: row.openCount }
        : {
            type: 'choice',
            active: row.activeId,
            name: row.name,
            options: row.options.map((option) => ({ id: option.id, label: option.label, checked: option.isActive })),
            cost: row.cost,
            open: row.openCount,
          },
    ),
  }));

export const engineOpenQuestions = (engine: SwitchEngine) => {
  const questions = engine.openQuestions();
  return {
    total: questions.total,
    groupCount: questions.groups.length,
    foundation: questions.foundation,
    groups: questions.groups.map((group) => ({
      id: group.id,
      name: group.name,
      lines: [...group.decisionLines.map((line) => line.text), ...group.lines],
    })),
  };
};

export const engineSummary = (engine: SwitchEngine, state: SwitchState) => ({
  openTotal: engine.openTotal(),
  balance: engine.balance(state),
});
