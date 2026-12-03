import type { DetailsBlock, DetailsContext, DetailsListItem, DetailsModel } from './details-model.types';
import { renderIn } from './details-subject';
import { decisionKindOf, encodeDetailsKey, switchKindOf } from './details-target';

const DEFAULT_TITLE = 'Open questions';
const DEFAULT_SUMMARY = '{total} in {groups}';
const DEFAULT_FOUNDATION = 'General';
const LINKS_CLASS = 'links';

const openLabels = (context: DetailsContext) => {
  const labels = context.engine.config?.open?.labels ?? {};
  const own = context.config.openQuestions;
  return {
    title: own.title ?? labels.title ?? DEFAULT_TITLE,
    summary: own.summary ?? labels.summary ?? DEFAULT_SUMMARY,
    foundation: own.foundation ?? labels.foundation ?? DEFAULT_FOUNDATION,
  };
};

const foundationBlocks = (context: DetailsContext, title: string): DetailsBlock[] => {
  const { foundation } = context.engine.openQuestions();
  const decisionKind = decisionKindOf(context.engine);
  if (!foundation.length || !decisionKind) return [];
  const { foundationClass, link } = context.config.openQuestions;
  const items = foundation.map((line): DetailsListItem => ({
    type: 'link',
    link: { text: line.text, label: link, className: foundationClass, details: encodeDetailsKey(context.engine, decisionKind, line.id) },
  }));
  return [{ type: 'heading', text: title }, { type: 'list', className: LINKS_CLASS, items }];
};

const groupBlocks = (context: DetailsContext): DetailsBlock[] => {
  const switchKind = switchKindOf(context.engine) ?? '';
  const { groupClass } = context.config.openQuestions;
  return context.engine.openQuestions().groups.flatMap((group): DetailsBlock[] => [
    { type: 'heading', text: group.name, link: { text: group.name, className: groupClass, details: encodeDetailsKey(context.engine, switchKind, group.id) } },
    { type: 'list', items: [...group.decisionLines.map((line) => line.text), ...group.lines].map((text): DetailsListItem => ({ type: 'text', text })) },
  ]);
};

export const buildOpenQuestions = (context: DetailsContext): DetailsModel => {
  const labels = openLabels(context);
  const { groups, total } = context.engine.openQuestions();
  return {
    title: labels.title,
    subtitle: renderIn(context, labels.summary, { value: { total, groups: groups.length } }),
    close: { ...context.config.close, ...context.config.openQuestions.close },
    blocks: [...foundationBlocks(context, labels.foundation), ...groupBlocks(context)],
  };
};
