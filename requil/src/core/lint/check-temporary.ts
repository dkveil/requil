import { report, type LintContext } from './lint-context';

export const TEMPORARY_KEY = 'temporary';

const ADDRESS_SEPARATOR = '/';

export const checkTemporary = (context: LintContext, value: unknown, path: string) => {
  if (value === true) return;
  if (typeof value !== 'string' || !value.trim()) {
    report(context, 'error', 'temporary-type', path, 'temporary must be true or a stage address <concept>/<stage>.');
    return;
  }
  const { concepts } = context.bundle;
  if (!concepts.length) return;
  const [conceptId = '', stageId, ...rest] = value.trim().split(ADDRESS_SEPARATOR);
  const concept = concepts.find((candidate) => candidate.id === conceptId);
  const isStage = !!concept && !rest.length && (concept.stages ?? []).some((stage) => stage.id === stageId);
  if (!isStage) report(context, 'warning', 'temporary-unknown', path, `“${value}” is not a stage of a concept of this project (<concept>/<stage>).`);
};
