import type { Bundle, ConditionKeys, Entity, Finding } from '@core/model';
import type { EntityRegistry } from './entity-registry';

export type LintContext = {
  bundle: Bundle;
  registry: EntityRegistry;
  conditions: ConditionKeys;
  switchIds: Set<string> | null;
  parents: Map<string, string[]>;
  entity: Entity;
  findings: Finding[];
};

export const report = (context: LintContext, level: Finding['level'], code: string, path: string, message: string) => {
  const { entity } = context;
  context.findings.push({ level, code, message: path ? `${path}: ${message}` : message, file: entity.file, kind: entity.kind, id: entity.id, path });
};

export const joinPath = (base: string, key: string | number) => {
  if (typeof key === 'number') return `${base}[${key}]`;
  return base ? `${base}.${key}` : key;
};
