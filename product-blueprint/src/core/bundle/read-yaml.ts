import { parseDocument } from 'yaml';
import type { Finding } from '@core/model';
import { yamlErrorMessage } from '@core/format';

export type YamlRead = { value: unknown; findings: Finding[] };

export const readYaml = (text: string, file: string): YamlRead => {
  const document = parseDocument(text);
  const yamlError = yamlErrorMessage(document.errors);
  if (yamlError) return { value: null, findings: [{ level: 'error', code: 'yaml-syntax', message: yamlError, file }] };
  return { value: document.toJS(), findings: [] };
};

export const zodFindings = (file: string, issues: { path: PropertyKey[]; message: string }[], code: string): Finding[] =>
  issues.map((issue) => ({
    level: 'error',
    code,
    message: `${issue.path.map(String).join('.') || '(korzeń)'}: ${issue.message}`,
    file,
    path: issue.path.map(String).join('.'),
  }));
