import { templatePaths } from '@core/template';

import type { DetailsBlockConfig, KindLayoutConfig } from '@core/views';
import { buildScalarBlocks, buildListBlock, buildSectionBlocks, buildTextBlock } from './build-basic-blocks';
import { buildImpactBlocks } from './build-impact-blocks';
import { buildBackrefBlocks, buildLinkBlocks } from './build-reference-blocks';
import { buildRelationsBlock } from './build-relations-block';
import type { DetailsBlock, DetailsContext, DetailsModel } from './details-model.types';
import { type DetailsSubject, findSubject, renderIn } from './details-subject';
import { switchKindOf } from './details-target';

const DEFAULT_TITLE = ['{name}', '{title}', '{id}'];
const DEFAULT_SUBTITLE = '{$kind}';
const DEFAULT_RELATIONS_BLOCK: DetailsBlockConfig = { type: 'relations', limit: 12, mentions: true };

const templateFields = (templates: string[]): string[] =>
  templatePaths(templates).map((path) => path.split(/[.|]/)[0]?.trim() ?? '').filter(Boolean);

const defaultLayout = (context: DetailsContext, kind: string): KindLayoutConfig => {
  const summary = context.bundle.kinds[kind]?.summary;
  const lead: DetailsBlockConfig[] = summary ? [{ type: 'text', text: summary, tag: 'p', className: 'lead', hideEmpty: true }] : [];
  return {
    title: DEFAULT_TITLE,
    subtitle: DEFAULT_SUBTITLE,
    blocks: [...lead, { type: 'impact' }, { type: 'scalars', exclude: templateFields([...DEFAULT_TITLE, ...(summary ? [summary].flat() : [])]) }, { type: 'sections' }, DEFAULT_RELATIONS_BLOCK],
  };
};

const buildBlock = (context: DetailsContext, block: DetailsBlockConfig, subject: DetailsSubject): DetailsBlock[] => {
  if (block.type === 'text') return buildTextBlock(context, block, subject.scope);
  if (block.type === 'list') return buildListBlock(context, block, subject.scope);
  if (block.type === 'impact') return buildImpactBlocks(context, subject, block.groups);
  if (block.type === 'sections') return buildSectionBlocks(context, subject);
  if (block.type === 'scalars') return buildScalarBlocks(context, subject, block.title ?? context.config.scalarsTitle, block.exclude);
  if (block.type === 'backrefs') return buildBackrefBlocks(context, block, subject);
  if (block.type === 'relations') return buildRelationsBlock(context, subject.kind, subject.id, block);
  return buildLinkBlocks(context, block, subject);
};

const withSwitchRelations = (context: DetailsContext, kind: string, layout: KindLayoutConfig): KindLayoutConfig => {
  if (kind !== switchKindOf(context.engine) || layout.blocks.some((block) => block.type === 'relations')) return layout;
  return { ...layout, blocks: [...layout.blocks, DEFAULT_RELATIONS_BLOCK] };
};

export const buildEntityDetails = (context: DetailsContext, kind: string, id: string): DetailsModel | null => {
  const subject = findSubject(context, kind, id);
  if (!subject) return null;
  const layout = withSwitchRelations(context, kind, context.config.kinds[kind] ?? defaultLayout(context, kind));
  return {
    title: renderIn(context, layout.title, subject.scope),
    subtitle: layout.subtitle ? renderIn(context, layout.subtitle, subject.scope) : '',
    close: { ...context.config.close, ...layout.close },
    blocks: layout.blocks.flatMap((block) => buildBlock(context, block, subject)),
  };
};
