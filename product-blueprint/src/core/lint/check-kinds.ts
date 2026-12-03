import { referencedKinds, refKinds, splitItemPath, splitPath } from '@core/data';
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
      if (def.by && targets.some((target) => !hasField(target, def.by ?? ''))) problems.push(`pole by „${def.by}” nie istnieje w rodzaju docelowym`);
      if (def.separator && def.item && targets.some((target) => !hasField(target, splitItemPath(def.item ?? '').list))) problems.push(`lista item „${def.item}” nie istnieje w rodzaju docelowym`);
      return problems.map((message): Finding => ({ level: 'error', code: 'kind-ref-option', message: `Odwołanie do ${refKinds(def).join(' | ')}: ${message}.`, file, kind: kind.id }));
    });

export const checkKinds = (bundle: Bundle): Finding[] =>
  Object.values(bundle.kinds).flatMap((kind) => {
    const file = `kinds/${kind.id}.yaml`;
    const unknown = [...new Set(Object.values(kind.fields).flatMap(referencedKinds))].filter((id) => !bundle.kinds[id]);
    return [
      ...unknown.map((id): Finding => ({ level: 'error', code: 'kind-ref-unknown', message: `Pole odwołuje się do nieznanego rodzaju „${id}”.`, file, kind: kind.id })),
      ...refOptionFindings(bundle, kind, file),
    ];
  });
