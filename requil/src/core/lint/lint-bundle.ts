import type { Bundle, Entity, Finding } from '@core/model';
import { isRecord } from '@core/data';
import { checkKinds } from './check-kinds';
import { checkRepos } from './check-repos';
import { buildEntityRegistry } from './entity-registry';
import type { LintContext } from './lint-context';
import { report } from './lint-context';
import { validateObject } from './validate-value';

const readSwitchIds = (bundle: Bundle): Set<string> | null => {
  const config = bundle.switchesConfig;
  if (!isRecord(config) || typeof config.kind !== 'string') return null;
  return new Set((bundle.entities[config.kind] ?? []).map((entity) => entity.id));
};

const hasConditionKey = (value: unknown, keys: string[]): boolean => {
  if (Array.isArray(value)) return value.some((item) => hasConditionKey(item, keys));
  if (!isRecord(value)) return false;
  return keys.some((key) => key in value) || Object.values(value).some((item) => hasConditionKey(item, keys));
};

const usesConditions = (bundle: Bundle) => {
  const keys = [bundle.conditions.when, bundle.conditions.unless];
  return Object.values(bundle.entities).some((list) => list.some((entity) => hasConditionKey(entity.data, keys)));
};

const mergedKinds = (bundle: Bundle) => {
  const config = bundle.switchesConfig;
  const overlays = isRecord(config) && Array.isArray(config.overlays) ? config.overlays : [];
  return new Set(overlays.flatMap((overlay) => (isRecord(overlay) && overlay.op === 'merge' && typeof overlay.kind === 'string' ? [overlay.kind] : [])));
};

const checkEntityId = (context: LintContext, entity: Entity) => {
  const kind = context.bundle.kinds[entity.kind];
  if (!kind || kind.idField === false) return;
  const value = entity.data[kind.idField];
  if (value == null) {
    report(context, 'warning', 'id-missing', kind.idField, `missing field ${kind.idField} (should be “${entity.id}”).`);
    return;
  }
  if (String(value) !== entity.id) report(context, 'error', 'id-mismatch', kind.idField, `“${String(value)}” does not match the file name “${entity.id}”.`);
};

const multiParentFindings = (parents: Map<string, string[]>): Finding[] =>
  [...parents.entries()]
    .filter(([, owners]) => owners.length > 1)
    .map(([key, owners]) => {
      const [kind = '', id = ''] = key.split(':');
      return { level: 'warning', code: 'children-multi-parent', message: `“${id}” is a child of several entities: ${owners.join(', ')}.`, kind, id };
    });

export const lintBundle = (bundle: Bundle): Finding[] => {
  const { registry, duplicates } = buildEntityRegistry(bundle);
  const switchIds = readSwitchIds(bundle);
  const findings: Finding[] = [...checkKinds(bundle), ...checkRepos(bundle)];
  if (!switchIds && usesConditions(bundle)) findings.push({ level: 'warning', code: 'switches-missing', message: 'No switches.yaml with a kind field: presence conditions were not checked.' });
  const merged = mergedKinds(bundle);
  for (const duplicate of duplicates.filter((item) => !merged.has(item.kind))) {
    findings.push({ level: 'warning', code: 'duplicate-id', message: `Entity “${duplicate.id}” of kind ${duplicate.kind} defined more than once: ${duplicate.owners.join(', ')}.`, kind: duplicate.kind, id: duplicate.id });
  }
  const parents = new Map<string, string[]>();
  for (const [kindId, list] of Object.entries(bundle.entities)) {
    const kind = bundle.kinds[kindId];
    if (!kind) continue;
    for (const entity of list) {
      const context: LintContext = { bundle, registry, conditions: bundle.conditions, switchIds, parents, entity, findings };
      checkEntityId(context, entity);
      validateObject(context, entity.data, { fields: kind.fields, open: kind.open, idField: kind.idField }, '');
    }
  }
  return [...findings, ...multiParentFindings(parents)];
};

export const checkBundle = (bundle: Bundle): Finding[] => [...bundle.findings, ...lintBundle(bundle)];
