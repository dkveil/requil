import { isRecord } from '@core/data';
import type { Finding, ProjectFiles, ViewDef } from '@core/model';

export type AttachedCardTemplates = { view: ViewDef; findings: Finding[] };

const HTML_CARD_TYPE = 'html';
const CURRENT_DIR_PREFIX = './';
const HTML_EXTENSION = '.html';

const templatePathOf = (node: unknown): string | null => {
  if (!isRecord(node) || !isRecord(node.card) || node.card.type !== HTML_CARD_TYPE) return null;
  const { template } = node.card;
  if (typeof template !== 'string' || !template.endsWith(HTML_EXTENSION)) return null;
  return template.startsWith(CURRENT_DIR_PREFIX) ? template.slice(CURRENT_DIR_PREFIX.length) : template;
};

export const attachCardTemplates = (view: ViewDef, files: ProjectFiles, file: string): AttachedCardTemplates => {
  const { nodes } = view;
  if (!Array.isArray(nodes) || !nodes.some((node) => templatePathOf(node) != null)) return { view, findings: [] };
  const findings: Finding[] = [];
  const attached = nodes.map((node: unknown) => {
    const path = templatePathOf(node);
    if (path == null || !isRecord(node) || !isRecord(node.card)) return node;
    const html = files[path];
    if (html != null) return { ...node, card: { ...node.card, html } };
    const kind = typeof node.kind === 'string' ? ` (kind “${node.kind}”)` : '';
    findings.push({ level: 'error', code: 'card-template-missing', message: `card template “${path}”${kind} is not a file of the project.`, file });
    return node;
  });
  return { view: { ...view, nodes: attached }, findings };
};
