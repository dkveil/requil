import { isVirtualKind, referencedKinds, refKinds, splitItemPath, splitPath } from '@core/data';
import type { Bundle, FieldDef, Finding, KindDef } from '@core/model';

const refDefsOf = (def: FieldDef): Extract<FieldDef, { type: 'ref' }>[] => {
  switch (def.type) {
    case 'ref':
      return [def];
    case 'list':
    case 'map':
      return refDefsOf(def.of);
    case 'object':
      return Object.values(def.fields).flatMap(refDefsOf);
    default:
      return [];
  }
};

const hasField = (kind: KindDef | undefined, path: string) => {
  const [head = ''] = splitPath(path);
  return !!kind && (head in kind.fields || kind.idField === head);
};

const refOptionFindings = (bundle: Bundle, kind: KindDef, file: string): Finding[] =>
  Object.values(kind.fields)
    .flatMap(refDefsOf)
    .flatMap((def) => {
      const targets = refKinds(def).map((id) => bundle.kinds[id]).filter((target): target is KindDef => !!target);
      const problems: string[] = [];
      if (def.by && targets.some((target) => !hasField(target, def.by ?? ''))) problems.push(`by field “${def.by}” does not exist in the target kind`);
      if (def.separator && def.item && targets.some((target) => !hasField(target, splitItemPath(def.item ?? '').list))) problems.push(`item list “${def.item}” does not exist in the target kind`);
      return problems.map((message): Finding => ({ level: 'error', code: 'kind-ref-option', message: `Reference to ${refKinds(def).join(' | ')}: ${message}.`, file, kind: kind.id }));
    });

const BODY_TYPES: FieldDef['type'][] = ['text', 'string'];

const bodyFindings = (kind: KindDef, file: string): Finding[] => {
  const { body } = kind;
  if (!body) return [];
  const error = (code: string, message: string): Finding => ({ level: 'error', code, message, file, kind: kind.id });
  const def = kind.fields[body];
  return [
    ...(kind.sections?.length ? [error('kind-body-sections', `The kind has both body (${body}) and sections; use one of them.`)] : []),
    ...(!def ? [error('kind-body-field', `The body field “${body}” is not among the fields.`)] : []),
    ...(def && !BODY_TYPES.includes(def.type) ? [error('kind-body-field', `The body field “${body}” must be of type text or string, not ${def.type}.`)] : []),
  ];
};

export const checkKinds = (bundle: Bundle): Finding[] =>
  Object.values(bundle.kinds).flatMap((kind) => {
    const file = `kinds/${kind.id}.yaml`;
    const refTargets = new Set(Object.values(kind.fields).flatMap(refDefsOf).flatMap(refKinds));
    const unknown = [...new Set(Object.values(kind.fields).flatMap(referencedKinds))].filter((id) => !bundle.kinds[id] && !(isVirtualKind(id) && refTargets.has(id)));
    return [
      ...unknown.map((id): Finding => ({ level: 'error', code: 'kind-ref-unknown', message: `The field references an unknown kind “${id}”.`, file, kind: kind.id })),
      ...refOptionFindings(bundle, kind, file),
      ...bodyFindings(kind, file),
    ];
  });
