import type { FieldDef, Finding, ImportedEntity, KindDef } from '@core/model';
import { isRecord } from '@core/data';
import { fillTemplate } from '@core/template';
import { slugify, uniqueSlug } from '@shared/lib/slugify';
import type { ExportDef, ExportRoot } from './export-def.schema';
import { mapFields } from './walk-fields';

export type DisassembleResult = { entities: ImportedEntity[]; orders: Record<string, string[]>; findings: Finding[] };

type DisassembleContext = {
  def: ExportDef;
  kinds: Record<string, KindDef>;
  taken: Map<string, Set<string>>;
  result: DisassembleResult;
};

const takenIds = (context: DisassembleContext, kind: string) => {
  const taken = context.taken.get(kind) ?? new Set<string>();
  context.taken.set(kind, taken);
  return taken;
};

const resolveId = (context: DisassembleContext, kindId: string, item: Record<string, unknown>, preferred: string | null) => {
  const kind = context.kinds[kindId];
  const taken = takenIds(context, kindId);
  const explicit = preferred ?? (kind && kind.idField !== false && item[kind.idField] != null ? String(item[kind.idField]) : null);
  if (explicit != null) {
    if (taken.has(explicit)) {
      context.result.findings.push({ level: 'error', code: 'import-duplicate', message: `Powtórzone id „${explicit}” rodzaju ${kindId}.`, kind: kindId, id: explicit });
      const unique = uniqueSlug(explicit, taken);
      taken.add(unique);
      return unique;
    }
    taken.add(explicit);
    return explicit;
  }
  const template = context.def.ids[kindId] ?? kind?.idFrom;
  const source = template ? fillTemplate(template, item) : `${kindId}-${taken.size + 1}`;
  const id = uniqueSlug(slugify(source), taken);
  taken.add(id);
  return id;
};

const splitEntity = (context: DisassembleContext, kindId: string, item: unknown, preferredId: string | null = null): string => {
  if (!isRecord(item)) throw new Error(`Element rodzaju ${kindId} nie jest obiektem.`);
  const id = resolveId(context, kindId, item, preferredId);
  const entity: ImportedEntity = { kind: kindId, id, data: {} };
  context.result.entities.push(entity);
  (context.result.orders[kindId] ??= []).push(id);
  const fields = context.kinds[kindId]?.fields ?? {};
  entity.data = mapFields(context.kinds, item, fields, (childKind, child) => (isRecord(child) ? splitEntity(context, childKind, child) : child));
  return id;
};

const splitRoot = (context: DisassembleContext, root: ExportRoot, value: unknown) => {
  if (value == null) return;
  if (root.as === 'single') {
    splitEntity(context, root.kind, value, root.id ?? null);
    return;
  }
  if (root.as === 'map') {
    if (!isRecord(value)) throw new Error(`Klucz „${root.key}” powinien być mapą.`);
    for (const [key, item] of Object.entries(value)) splitEntity(context, root.kind, item, key);
    return;
  }
  if (!Array.isArray(value)) throw new Error(`Klucz „${root.key}” powinien być listą.`);
  for (const item of value) splitEntity(context, root.kind, item);
};

export const disassemble = (json: unknown, def: ExportDef, kinds: Record<string, KindDef>): DisassembleResult => {
  if (!isRecord(json)) throw new Error('Dokument JSON musi być obiektem.');
  const context: DisassembleContext = { def, kinds, taken: new Map(), result: { entities: [], orders: {}, findings: [] } };
  for (const root of def.root) {
    if (!(root.key in json)) context.result.findings.push({ level: 'warning', code: 'import-key-missing', message: `Dokument nie ma klucza „${root.key}”.` });
    splitRoot(context, root, json[root.key]);
  }
  const known = new Set(def.root.map((root) => root.key));
  for (const key of Object.keys(json)) {
    if (!known.has(key)) context.result.findings.push({ level: 'warning', code: 'import-key-unknown', message: `Klucz „${key}” nie jest objęty eksportem i zostanie pominięty.` });
  }
  return context.result;
};

const childKindsOf = (def: FieldDef): string[] => {
  if (def.type === 'children') return [def.kind];
  if (def.type === 'list' || def.type === 'map') return childKindsOf(def.of);
  if (def.type === 'object') return Object.values(def.fields).flatMap(childKindsOf);
  return [];
};

export const exportKinds = (def: ExportDef, kinds: Record<string, KindDef>) => {
  const found = new Set<string>();
  const visit = (kindId: string) => {
    if (found.has(kindId)) return;
    found.add(kindId);
    const kind = kinds[kindId];
    if (!kind) return;
    for (const field of Object.values(kind.fields)) for (const child of childKindsOf(field)) visit(child);
  };
  for (const root of def.root) visit(root.kind);
  return [...found];
};
