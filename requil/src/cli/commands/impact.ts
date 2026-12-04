import { conceptImpactIds, switchReport, type SwitchReport } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printJsonWithin, printText } from '../query-output';

const REPORT_SEPARATOR = '\n\n';

const reportText = (report: SwitchReport) => {
  const head = [`${report.address}: ${report.name}`, `cost: ${report.cost}`];
  if (report.requires.length) head.push(`requires: ${report.requires.join(', ')}`);
  const groups = report.groups.flatMap((group) => [
    `## ${group.title} (${group.lines.length})`,
    ...group.lines.map((line) => (line.target ? `${line.text}\t${line.target}` : line.text)),
  ]);
  return [...head, ...groups].join('\n');
};

const shrinkReport = (report: SwitchReport): SwitchReport | null => {
  const longest = Math.max(0, ...report.groups.map((group) => group.lines.length));
  if (longest <= 1) return null;
  const keep = Math.floor(longest / 2);
  return { ...report, groups: report.groups.map((group) => ({ ...group, lines: group.lines.slice(0, keep) })) };
};

const shrinkReports = (reports: SwitchReport[]): SwitchReport[] | null => {
  const shrunk = reports.map(shrinkReport);
  if (shrunk.every((report) => report == null)) return reports.length > 1 ? reports.slice(0, Math.ceil(reports.length / 2)) : null;
  return shrunk.map((report, position) => report ?? reports[position]).filter((report): report is SwitchReport => !!report);
};

export const runImpact = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'impact <dir> <switch id | @concept/id | @stage/concept/stage>');
  const scope = conceptImpactIds(indexed.index, target);
  if (scope) {
    if ('error' in scope) return reportError(scope.error, paging);
    const results = scope.ids.map((id) => switchReport(indexed.bundle, indexed.index, id));
    const failed = results.find((result) => 'error' in result);
    if (failed && 'error' in failed) return reportError(failed.error, paging);
    const reports = results.flatMap((result) => ('report' in result ? [result.report] : []));
    const head = `${scope.address}: ${scope.name} (${reports.length} ${reports.length === 1 ? 'feature' : 'features'})`;
    if (paging.json) printJsonWithin(reports, paging, shrinkReports);
    else printText([head, ...reports.map(reportText)].join(REPORT_SEPARATOR), paging);
    return 0;
  }
  const result = switchReport(indexed.bundle, indexed.index, target);
  if ('error' in result) return reportError(result.error, paging);
  if (paging.json) printJsonWithin(result.report, paging, shrinkReport);
  else printText(reportText(result.report), paging);
  return 0;
};
