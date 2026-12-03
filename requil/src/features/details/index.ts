import { registerViewKindMatcher } from './model/register-view-kind-matcher';

registerViewKindMatcher();

export { DetailsPanel } from './components/details-panel';
export type { DetailsActions } from './components/details-link';
export { RelationsBlock } from './components/relations-block';
export { WikiText } from './components/wiki-text';
export { showDetails, useShowDetails } from './hooks/use-show-details';
export { buildDetails } from './model/build-details';
export { buildRelationsBlock } from './model/build-relations-block';
export type {
  DetailsBlock,
  DetailsContext,
  DetailsLink,
  DetailsListItem,
  DetailsModel,
  RelationsGroupModel,
  RelationsItem,
  RelationsSection,
} from './model/details-model.types';
export {
  OPEN_QUESTIONS_TARGET,
  decodeDetailsKey,
  encodeDetailsKey,
  isOpenQuestionsTarget,
  isPanelBound,
  isSameEntity,
  switchKindOf,
} from './model/details-target';
