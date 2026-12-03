import type { GraphNodeConfig, HtmlCardConfig } from '@core/views';
import { parseCardTemplate, type CardTemplate } from '@shared/lib/html-card';
import { slugify } from '@shared/lib/slugify';

const MAX_CACHED_TEMPLATES = 64;
const HTML_EXTENSION_PATTERN = /\.html$/;

const parsedTemplates = new Map<string, CardTemplate>();

export const cardTemplateOf = (html: string): CardTemplate => {
  const cached = parsedTemplates.get(html);
  if (cached) return cached;
  if (parsedTemplates.size >= MAX_CACHED_TEMPLATES) parsedTemplates.clear();
  const template = parseCardTemplate(html);
  parsedTemplates.set(html, template);
  return template;
};

export const cardTemplateKey = (path: string) => slugify(path.replace(HTML_EXTENSION_PATTERN, ''));

export const htmlCardOf = (nodeConfig: GraphNodeConfig): HtmlCardConfig | null => (nodeConfig.card.type === 'html' ? nodeConfig.card : null);
