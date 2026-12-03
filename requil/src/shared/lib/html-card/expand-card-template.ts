import type { CardItem, CardTemplateScope, TemplateAttribute, TemplateElement, TemplateNode } from './card-template.types';
import { ALLOWED_TAGS, EACH_ATTRIBUTE, IF_ATTRIBUTE, isAllowedAttribute, isSafeAttributeValue, VOID_TAGS } from './sanitize-rules';

const TEXT_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const TEXT_ESCAPE_PATTERN = /[&<>]/g;
const ATTRIBUTE_ESCAPE_PATTERN = /[&<>"]/g;
const PLACEHOLDER_MARK = '{';
const CLASS_ATTRIBUTE = 'class';
const FEATURE_ATTRIBUTE = 'data-feature';
const CONTROL_ATTRIBUTES = new Set([EACH_ATTRIBUTE, IF_ATTRIBUTE]);
const LINK_TAG = 'a';
const LINK_ATTRIBUTES: TemplateAttribute[] = [
  { name: 'target', value: '_blank' },
  { name: 'rel', value: 'noopener noreferrer' },
];

export const escapeText = (value: string) => value.replace(TEXT_ESCAPE_PATTERN, (char) => TEXT_ESCAPES[char] ?? char);

export const escapeAttribute = (value: string) => value.replace(ATTRIBUTE_ESCAPE_PATTERN, (char) => TEXT_ESCAPES[char] ?? char);

const fillText = <S>(adapter: CardTemplateScope<S>, scope: S, text: string) => (text.includes(PLACEHOLDER_MARK) ? adapter.fill(scope, text) : text);

const attributeOf = (attributes: TemplateAttribute[], name: string) => attributes.find((attribute) => attribute.name === name)?.value;

const withItemOrigin = <S>(attributes: TemplateAttribute[], item?: CardItem<S>): TemplateAttribute[] => {
  if (!item?.className && !item?.feature) return attributes;
  const classes = [attributeOf(attributes, CLASS_ATTRIBUTE), item.className].filter(Boolean).join(' ');
  const rest = attributes.filter((attribute) => attribute.name !== CLASS_ATTRIBUTE && attribute.name !== FEATURE_ATTRIBUTE);
  return [
    ...(classes ? [{ name: CLASS_ATTRIBUTE, value: classes }] : []),
    ...rest,
    ...(item.feature ? [{ name: FEATURE_ATTRIBUTE, value: item.feature }] : []),
  ];
};

const renderAttributes = (attributes: TemplateAttribute[]) =>
  attributes.map(({ name, value }) => ` ${name}="${escapeAttribute(value)}"`).join('');

const renderElement = <S>(element: TemplateElement, scope: S, adapter: CardTemplateScope<S>, item?: CardItem<S>): string => {
  const condition = attributeOf(element.attributes, IF_ATTRIBUTE);
  if (!ALLOWED_TAGS.has(element.tag)) return '';
  if (condition != null && !adapter.isPresent(scope, condition.trim())) return '';
  const filled = element.attributes
    .filter((attribute) => !CONTROL_ATTRIBUTES.has(attribute.name) && isAllowedAttribute(element.tag, attribute.name))
    .map((attribute) => ({ name: attribute.name, value: fillText(adapter, scope, attribute.value) }))
    .filter((attribute) => isSafeAttributeValue(element.tag, attribute.name, attribute.value));
  const attributes = element.tag === LINK_TAG ? [...filled, ...LINK_ATTRIBUTES] : filled;
  const open = `<${element.tag}${renderAttributes(withItemOrigin(attributes, item))}>`;
  if (VOID_TAGS.has(element.tag)) return open;
  return `${open}${expandNodes(element.children, scope, adapter)}</${element.tag}>`;
};

const expandNode = <S>(node: TemplateNode, scope: S, adapter: CardTemplateScope<S>): string => {
  if (node.type === 'text') return escapeText(fillText(adapter, scope, node.text));
  const each = attributeOf(node.attributes, EACH_ATTRIBUTE);
  if (each == null) return renderElement(node, scope, adapter);
  return adapter
    .items(scope, each.trim())
    .map((item) => renderElement(node, item.scope, adapter, item))
    .join('');
};

const expandNodes = <S>(nodes: TemplateNode[], scope: S, adapter: CardTemplateScope<S>): string =>
  nodes.map((node) => expandNode(node, scope, adapter)).join('');

export const expandCardTemplate = <S>(nodes: TemplateNode[], scope: S, adapter: CardTemplateScope<S>): string =>
  expandNodes(nodes, scope, adapter);
