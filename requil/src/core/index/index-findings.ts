import type { Bundle, Finding } from '@core/model';

import { buildProjectIndex } from './build-project-index';
import { isVirtualNode } from './virtual-nodes';
import type { BrokenLink, IndexEntity, IndexSettings, ProjectIndex } from './index.types';

export const SUMMARY_MIN_CHARS = 20;
export const SUMMARY_MAX_CHARS = 160;

const brokenLinkFinding = (index: ProjectIndex, link: BrokenLink): Finding => {
  const source = index.byAddress.get(link.from);
  const hint = link.candidates.length ? ` Did you mean: ${link.candidates.join(', ')}?` : '';
  const base = { kind: source?.kind, id: source?.id, file: source?.file, path: link.path };
  if (link.reason === 'ambiguous') {
    return { ...base, level: 'warning', code: 'link-ambiguous', message: `wikilink [[${link.target}]] matches several entities; add the kind (kind/id).${hint}` };
  }
  if (link.reason === 'alias-unknown') {
    const known = link.candidates.length ? ` Aliases from uses: ${link.candidates.join(', ')}.` : ' The project has no uses.';
    return { ...base, level: 'error', code: 'link-alias', message: `wikilink [[${link.target}]] has an unknown project alias (not in uses).${known}` };
  }
  if (link.reason === 'item-missing') {
    return { ...base, level: 'error', code: 'link-missing', message: `wikilink [[${link.target}]] points to a missing list item of entity ${link.candidates.join(', ')}.` };
  }
  return { ...base, level: 'error', code: 'link-missing', message: `wikilink [[${link.target}]] points to a missing entity.${hint}` };
};

const summaryFinding = (entity: IndexEntity, code: string, message: string): Finding => ({
  level: 'warning',
  code,
  message: `entity ${entity.address}: ${message}`,
  kind: entity.kind,
  id: entity.id,
  file: entity.file,
});

const lengthFindings = (entity: IndexEntity): Finding[] => {
  const { summary, kind } = entity;
  if (!summary) return [summaryFinding(entity, 'summary-empty', `empty summary (summary template of kind ${kind}).`)];
  if (summary.length < SUMMARY_MIN_CHARS) return [summaryFinding(entity, 'summary-short', `summary shorter than ${SUMMARY_MIN_CHARS} chars (“${summary}”); add context in the summary template of kind ${kind}.`)];
  if (summary.length > SUMMARY_MAX_CHARS) return [summaryFinding(entity, 'summary-long', `summary longer than ${SUMMARY_MAX_CHARS} chars (${summary.length}); trim it in the template, e.g. {field|cut:140}.`)];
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
      return group.map((entity) => summaryFinding(entity, 'summary-duplicate', `same summary as ${addresses.filter((address) => address !== entity.address).join(', ')}; add distinguishing context.`));
    });
};

const documentEntities = (index: ProjectIndex) => index.entities.filter((entity) => !isVirtualNode(entity));

export const findingsOfIndex = (index: ProjectIndex): Finding[] => [
  ...index.brokenLinks.map((link) => brokenLinkFinding(index, link)),
  ...documentEntities(index).flatMap(lengthFindings),
  ...duplicateFindings(documentEntities(index)),
];

export const indexFindings = (bundle: Bundle, settings?: IndexSettings): Finding[] => findingsOfIndex(buildProjectIndex(bundle, settings));
