import type { Finding } from '@core/model';

const LEVEL_LABEL: Record<Finding['level'], string> = { error: 'ERROR', warning: 'warning' };

const location = (finding: Finding) => {
  if (finding.file) return finding.file;
  if (finding.kind) return `${finding.kind}${finding.id ? `/${finding.id}` : ''}`;
  return 'project';
};

export const countFindings = (findings: Finding[]) => ({
  errors: findings.filter((finding) => finding.level === 'error').length,
  warnings: findings.filter((finding) => finding.level === 'warning').length,
});

export const printFindings = (findings: Finding[]) => {
  const sorted = [...findings].sort((left, right) => (left.level === right.level ? 0 : left.level === 'error' ? -1 : 1));
  for (const finding of sorted) console.log(`${LEVEL_LABEL[finding.level]} ${location(finding)}: ${finding.message} [${finding.code}]`);
  const { errors, warnings } = countFindings(findings);
  console.log(`Errors: ${errors}, warnings: ${warnings}.`);
};
