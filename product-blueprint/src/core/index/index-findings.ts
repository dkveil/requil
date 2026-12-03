import type { Bundle, Finding } from '@core/model';

import { buildProjectIndex } from './build-project-index';
import type { BrokenLink, IndexEntity, IndexSettings, ProjectIndex } from './index.types';

export const SUMMARY_MIN_CHARS = 20;
export const SUMMARY_MAX_CHARS = 160;

const brokenLinkFinding = (index: ProjectIndex, link: BrokenLink): Finding => {
  const source = index.byAddress.get(link.from);
  const hint = link.candidates.length ? ` Może: ${link.candidates.join(', ')}.` : '';
  const base = { kind: source?.kind, id: source?.id, file: source?.file, path: link.path };
  if (link.reason === 'ambiguous') {
    return { ...base, level: 'warning', code: 'link-ambiguous', message: `wikilink [[${link.target}]] pasuje do kilku bytów; dopisz rodzaj (rodzaj/id).${hint}` };
  }
  if (link.reason === 'alias-unknown') {
    const known = link.candidates.length ? ` Aliasy z uses: ${link.candidates.join(', ')}.` : ' Projekt nie ma uses.';
    return { ...base, level: 'error', code: 'link-alias', message: `wikilink [[${link.target}]] ma nieznany alias projektu (brak w uses).${known}` };
  }
  if (link.reason === 'item-missing') {
    return { ...base, level: 'error', code: 'link-missing', message: `wikilink [[${link.target}]] wskazuje nieistniejący element listy bytu ${link.candidates.join(', ')}.` };
  }
  return { ...base, level: 'error', code: 'link-missing', message: `wikilink [[${link.target}]] wskazuje nieistniejący byt.${hint}` };
};

const summaryFinding = (entity: IndexEntity, code: string, message: string): Finding => ({
  level: 'warning',
  code,
  message: `byt ${entity.address}: ${message}`,
  kind: entity.kind,
  id: entity.id,
  file: entity.file,
});

const lengthFindings = (entity: IndexEntity): Finding[] => {
  const { summary, kind } = entity;
  if (!summary) return [summaryFinding(entity, 'summary-empty', `puste streszczenie (szablon summary rodzaju ${kind}).`)];
  if (summary.length < SUMMARY_MIN_CHARS) return [summaryFinding(entity, 'summary-short', `streszczenie krótsze niż ${SUMMARY_MIN_CHARS} znaków („${summary}”); dodaj kontekst w szablonie summary rodzaju ${kind}.`)];
  if (summary.length > SUMMARY_MAX_CHARS) return [summaryFinding(entity, 'summary-long', `streszczenie dłuższe niż ${SUMMARY_MAX_CHARS} znaków (${summary.length}); przytnij w szablonie, np. {pole|cut:140}.`)];
  return [];
};

const duplicateFindings = (entities: IndexEntity[]): Finding[] => {
  const groups = new Map<string, IndexEntity[]>();
  for (const entity of entities.filter((item) => item.summary)) {
    const key = `${entity.kind}\t${entity.summary}`;
    groups.set(key, [...(groups.get(key) ?? []), entity]);
  }
  return [...groups.values()]
    .filter((group) => group.length > 1)
    .flatMap((group) => {
      const addresses = group.map((entity) => entity.address);
      return group.map((entity) => summaryFinding(entity, 'summary-duplicate', `to samo streszczenie co ${addresses.filter((address) => address !== entity.address).join(', ')}; dodaj kontekst odróżniający.`));
    });
};

export const findingsOfIndex = (index: ProjectIndex): Finding[] => [
  ...index.brokenLinks.map((link) => brokenLinkFinding(index, link)),
  ...index.entities.flatMap(lengthFindings),
  ...duplicateFindings(index.entities),
];

export const indexFindings = (bundle: Bundle, settings?: IndexSettings): Finding[] => findingsOfIndex(buildProjectIndex(bundle, settings));
