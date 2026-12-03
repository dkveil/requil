import { childDef, embeddedId, isRecord, itemDef, kindObjectDef } from '@core/data';
import type { Bundle } from '@core/model';
import type { Overlay, OverlayImpact } from '@core/switches/switches-config.schema';
import { entityScope, render, type TemplateScope } from '@core/template';

import type { ImpactCollector, ImpactInput } from './impact.types';

const emit = (bundle: Bundle, impact: OverlayImpact, scope: TemplateScope, collect: ImpactCollector, kind: string, id: string) =>
  collect(impact.group, render(impact.text, { bundle, scope }), { kind, id });

const embeddedLines = (bundle: Bundle, overlay: Overlay, impact: OverlayImpact, source: unknown, collect: ImpactCollector) => {
  if (!Array.isArray(source)) return;
  for (const value of source) {
    const id = embeddedId(bundle, overlay.kind, value);
    const scope: TemplateScope = { value, def: kindObjectDef(bundle, overlay.kind), vars: { entity: id, item: value } };
    emit(bundle, impact, scope, collect, overlay.kind, id);
  }
};

const targetScope = (bundle: Bundle, kind: string, id: string): TemplateScope => {
  const entity = (bundle.entities[kind] ?? []).find((item) => item.id === id);
  const base = entity ? entityScope(bundle, entity) : { value: {} };
  return { ...base, vars: { entity: id } };
};

const mapLines = (bundle: Bundle, overlay: Overlay & { list: string }, impact: OverlayImpact, source: unknown, collect: ImpactCollector) => {
  if (!isRecord(source)) return;
  const listDef = itemDef(childDef(kindObjectDef(bundle, overlay.kind), overlay.list));
  for (const [id, items] of Object.entries(source)) {
    const parent = targetScope(bundle, overlay.kind, id);
    if (impact.per === 'entity') {
      emit(bundle, impact, parent, collect, overlay.kind, id);
      continue;
    }
    for (const value of Array.isArray(items) ? items : []) {
      emit(bundle, impact, { value, def: listDef, parent, vars: { entity: id, item: value } }, collect, overlay.kind, id);
    }
  }
};

export const overlayImpact = ({ bundle, config, switchEntity }: ImpactInput, collect: ImpactCollector) => {
  for (const overlay of config.overlays) {
    if (!overlay.impact) continue;
    const source = switchEntity.data[overlay.source];
    if (overlay.op === 'add' || overlay.op === 'merge') embeddedLines(bundle, overlay, overlay.impact, source, collect);
    else mapLines(bundle, overlay, overlay.impact, source, collect);
  }
};
