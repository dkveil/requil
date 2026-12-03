import { mentionsId } from '@core/data';
import { entityScope, type TemplateScope } from '@core/template';
import type { BackrefsBlockConfig, CardBlockConfig, LinkSourceConfig, LinksBlockConfig } from '@core/views';
import { buildListBlock, buildTextBlock, headingBlocks } from './build-basic-blocks';
import type { DetailsBlock, DetailsContext, DetailsLink } from './details-model.types';
import { type DetailsSubject, findSubject, renderIn, valueAt } from './details-subject';
import { encodeDetailsKey } from './details-target';
import { resolveGo } from './resolve-go';

const DEFAULT_LINK_CLASS = 'go';

const buildCardBlocks = (context: DetailsContext, blocks: CardBlockConfig[], scope: TemplateScope): DetailsBlock[] =>
  blocks.flatMap((block) => (block.type === 'text' ? buildTextBlock(context, block, scope) : buildListBlock(context, block, scope)));

export const buildBackrefBlocks = (context: DetailsContext, block: BackrefsBlockConfig, subject: DetailsSubject): DetailsBlock[] => {
  const { bundle } = context;
  const referring = (bundle.entities[block.kind] ?? []).filter((entity) => mentionsId(valueAt(context, entityScope(bundle, entity), block.field), subject.id));
  if (!referring.length) return [];
  return [
    ...headingBlocks(block.title),
    ...referring.map((entity): DetailsBlock => ({
      type: 'card',
      className: block.className,
      blocks: buildCardBlocks(context, block.blocks, entityScope(bundle, entity)),
    })),
  ];
};

const referencedIds = (context: DetailsContext, subject: DetailsSubject, field: string): string[] => {
  const value = valueAt(context, subject.scope, field);
  const values = Array.isArray(value) ? value : [value];
  return values.filter((item): item is string => typeof item === 'string' && !!item);
};

const detailsLink = (context: DetailsContext, source: LinkSourceConfig, id: string): DetailsLink | null => {
  const target = findSubject(context, source.kind, id);
  if (!target) return null;
  return {
    text: renderIn(context, source.text, target.scope),
    className: source.className ?? DEFAULT_LINK_CLASS,
    details: encodeDetailsKey(context.engine, source.kind, id),
  };
};

const goLink = (context: DetailsContext, source: LinkSourceConfig, id: string): DetailsLink => {
  const target = findSubject(context, source.kind, id);
  const resolved = resolveGo(context, source.kind, id);
  return {
    text: renderIn(context, source.text, target?.scope ?? { value: { id } }),
    label: resolved.label,
    className: source.className ?? DEFAULT_LINK_CLASS,
    go: resolved.go,
  };
};

const sourceLinks = (context: DetailsContext, source: LinkSourceConfig, subject: DetailsSubject): DetailsLink[] =>
  referencedIds(context, subject, source.field).flatMap((id) => {
    const link = source.mode === 'go' ? goLink(context, source, id) : detailsLink(context, source, id);
    return link ? [link] : [];
  });

export const buildLinkBlocks = (context: DetailsContext, block: LinksBlockConfig, subject: DetailsSubject): DetailsBlock[] => {
  const links = block.sources.flatMap((source) => sourceLinks(context, source, subject));
  return links.length ? [...headingBlocks(block.title), { type: 'links', links }] : [];
};
