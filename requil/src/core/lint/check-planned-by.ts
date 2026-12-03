import type { ConceptDef } from '@core/model';
import { report, type LintContext } from './lint-context';

export const PLANNED_BY_KEY = 'plannedBy';

const PLANNED_BY_SEPARATOR = '/';

const conceptParts = (concept: ConceptDef) => new Set([...concept.features, ...(concept.stages ?? []).map((stage) => stage.id)]);

export const checkPlannedBy = (context: LintContext, value: unknown, path: string) => {
  if (typeof value !== 'string' || !value.trim()) {
    report(context, 'error', 'planned-by-type', path, 'plannedBy must be <concept>/<stage or feature>.');
    return;
  }
  const { concepts } = context.bundle;
  if (!concepts.length) return;
  const [conceptId = '', part, ...rest] = value.split(PLANNED_BY_SEPARATOR);
  const concept = concepts.find((candidate) => candidate.id === conceptId);
  if (!concept || rest.length) {
    report(context, 'warning', 'planned-by-unknown', path, `“${value}” does not point to a concept of this project.`);
    return;
  }
  if (part != null && !conceptParts(concept).has(part)) {
    report(context, 'warning', 'planned-by-unknown', path, `“${part}” is neither a stage nor a feature of concept “${concept.id}”.`);
  }
};
