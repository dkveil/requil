import { readStringList } from '@core/data';
import type { Entity } from '@core/model';
import { entityScope, render, type TemplateSource } from '@core/template';

import { choiceName, type SwitchContext, viewSwitch } from './switch-context';

export type OpenQuestionLine = { id: string; text: string };

export type OpenQuestionGroup = { id: string; name: string; decisionLines: OpenQuestionLine[]; lines: string[] };

export type OpenQuestions = { foundation: OpenQuestionLine[]; groups: OpenQuestionGroup[]; total: number };

const decisionEntities = (context: SwitchContext): Entity[] => {
  const decisions = context.config.open?.decisions;
  return decisions ? (context.bundle.entities[decisions.kind] ?? []) : [];
};

const relatedOf = (context: SwitchContext, decision: Entity): string[] => {
  const decisions = context.config.open?.decisions;
  return decisions ? readStringList(decision.data, decisions.related) : [];
};

const openLines = (context: SwitchContext, entity: Entity): string[] => {
  const field = context.config.open?.field;
  return field ? readStringList(entity.data, field) : [];
};

const decisionText = (context: SwitchContext, decision: Entity, template: TemplateSource): OpenQuestionLine => ({
  id: decision.id,
  text: render(template, { bundle: context.bundle, scope: entityScope(context.bundle, decision) }),
});

export const decisionsFor = (context: SwitchContext, switchId: string): Entity[] =>
  decisionEntities(context).filter((decision) => relatedOf(context, decision).includes(switchId));

export const openCountFor = (context: SwitchContext, entity: Entity): number =>
  decisionsFor(context, entity.id).length + openLines(context, entity).length;

export const openTotal = (context: SwitchContext): number =>
  context.switches.reduce((sum, entity) => sum + openLines(context, entity).length, 0) + decisionEntities(context).length;

const groupName = (context: SwitchContext, entity: Entity): string => {
  const view = viewSwitch(context, entity);
  return view.choice ? choiceName(context, view.choice) : view.name;
};

const openLineGroups = (context: SwitchContext): Omit<OpenQuestionGroup, 'decisionLines'>[] => {
  const groups = new Map<string, Omit<OpenQuestionGroup, 'decisionLines'>>();
  for (const entity of context.switches) {
    const lines = openLines(context, entity);
    if (!lines.length) continue;
    const key = viewSwitch(context, entity).choice || entity.id;
    const group = groups.get(key) ?? { id: entity.id, name: groupName(context, entity), lines: [] };
    for (const line of lines) if (!group.lines.includes(line)) group.lines.push(line);
    groups.set(key, group);
  }
  return [...groups.values()];
};

export const openQuestions = (context: SwitchContext): OpenQuestions => {
  const decisionConfig = context.config.open?.decisions;
  const decisions = decisionEntities(context);
  const groups = openLineGroups(context);
  for (const decision of decisions) {
    const [first] = relatedOf(context, decision);
    if (groups.some((group) => group.id === first)) continue;
    const entity = first ? context.byId.get(first) : undefined;
    if (entity) groups.push({ id: entity.id, name: groupName(context, entity), lines: [] });
  }
  const decisionLinesFor = (id: string): OpenQuestionLine[] =>
    decisionConfig
      ? decisions.filter((decision) => relatedOf(context, decision)[0] === id).map((decision) => decisionText(context, decision, decisionConfig.line))
      : [];
  const foundation = decisionConfig
    ? decisions.filter((decision) => !relatedOf(context, decision).length).map((decision) => decisionText(context, decision, decisionConfig.foundationLine))
    : [];
  const withDecisions = groups.map((group) => ({ ...group, decisionLines: decisionLinesFor(group.id) }));
  const total = foundation.length + withDecisions.reduce((sum, group) => sum + group.lines.length + group.decisionLines.length, 0);
  return { foundation, groups: withDecisions, total };
};
