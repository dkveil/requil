export type SchemaIssue = { path: PropertyKey[]; message: string };

const ROOT_LABEL = '(view)';

export const describeIssues = (issues: SchemaIssue[], rootLabel = ROOT_LABEL) =>
  issues.map((issue) => `${issue.path.map(String).join('.') || rootLabel}: ${issue.message}`).join('; ');
