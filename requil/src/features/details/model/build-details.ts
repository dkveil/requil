import type { DetailsTarget } from '@entities/project';

import { buildEntityDetails } from './build-entity-details';
import { buildOpenQuestions } from './build-open-questions';
import type { DetailsContext, DetailsModel } from './details-model.types';
import { isOpenQuestionsTarget } from './details-target';

export const buildDetails = (context: DetailsContext, target: DetailsTarget): DetailsModel | null => {
  if (!target) return null;
  if (isOpenQuestionsTarget(target)) return context.engine.enabled ? buildOpenQuestions(context) : null;
  if ('special' in target) return null;
  return buildEntityDetails(context, target.kind, target.id);
};
