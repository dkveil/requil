import { switchReport, type SwitchReport } from '@core/index';

import type { ParsedArgs } from '../parse-args';
import { openQuery, reportError } from '../query-context';
import { printJsonWithin, printText } from '../query-output';

const reportText = (report: SwitchReport) => {
  const head = [`${report.address}: ${report.name}`, `koszt: ${report.cost}`];
  if (report.requires.length) head.push(`wymaga: ${report.requires.join(', ')}`);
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

export const runImpact = (parsed: ParsedArgs) => {
  const { indexed, target, paging } = openQuery(parsed, 'impact <katalog> <id przełącznika>');
  const result = switchReport(indexed.bundle, indexed.index, target);
  if ('error' in result) return reportError(result.error, paging);
  if (paging.json) printJsonWithin(result.report, paging, shrinkReport);
  else printText(reportText(result.report), paging);
  return 0;
};
