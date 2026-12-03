import type { CardTemplate, TemplateAttribute, TemplateNode } from './card-template.types';
import { ALLOWED_TAGS, cleanCss, isAllowedAttribute, isSafeAttributeValue } from './sanitize-rules';

const HTML_MIME_TYPE = 'text/html';
const STYLE_SELECTOR = 'style';
const IMAGE_TAG = 'img';
const IMAGE_SOURCE = 'src';

const safeAttributes = (element: Element): TemplateAttribute[] =>
  [...element.attributes]
    .map((attribute) => ({ name: attribute.name.toLowerCase(), value: attribute.value }))
    .filter(({ name, value }) => isAllowedAttribute(element.localName, name) && isSafeAttributeValue(element.localName, name, value));

const toTemplateNodes = (node: Node): TemplateNode[] => {
  if (node.nodeType === Node.TEXT_NODE) return [{ type: 'text', text: node.textContent ?? '' }];
  if (!(node instanceof Element)) return [];
  const tag = node.localName;
  if (!ALLOWED_TAGS.has(tag)) return [];
  const attributes = safeAttributes(node);
  if (tag === IMAGE_TAG && !attributes.some((attribute) => attribute.name === IMAGE_SOURCE)) return [];
  return [
    {
      type: 'element',
      tag,
      attributes,
      children: [...node.childNodes].flatMap(toTemplateNodes),
    },
  ];
};

export const parseCardTemplate = (html: string): CardTemplate => {
  const document = new DOMParser().parseFromString(html, HTML_MIME_TYPE);
  const css = [...document.querySelectorAll(STYLE_SELECTOR)].map((style) => style.textContent ?? '').join('\n');
  return { nodes: [...document.body.childNodes].flatMap(toTemplateNodes), css: cleanCss(css) };
};
