export { baseAddress, formatAddress, formatItemAddress, formatLinkedAddress, parseAddress, splitAlias, type ParsedAddress } from './address';
export { buildProjectIndex } from './build-project-index';
export { resolveLink } from './collect-links';
export { compareText } from './compare-text';
export { findingsOfIndex, indexFindings, SUMMARY_MAX_CHARS, SUMMARY_MIN_CHARS } from './index-findings';
export { DEFAULT_INDEX_SETTINGS, resolveIndexSettings } from './index-settings';
export { hasListItem, itemValue } from './item-value';
export { findListItem, keyFieldOf } from './natural-key';
export { NOTES_PATH, parseWikilinks, type Wikilink } from './prose';
export { summarizeNode, summaryTemplateOf } from './summaries';
export { edgesOf, incomingEdges, outgoingEdges, type EdgeDirection, type EdgesOfOptions } from './queries/edges-of';
export { closestNames, editDistance } from './queries/edit-distance';
export { resolveIndexLink, type IndexLinkResolution } from './queries/resolve-index-link';
export { buildEntityCard, CARD_GROUP_LIMIT, formatEntityCard, type CardDirection, type CardGroup, type EntityCard } from './queries/entity-card';
export { findEntities, type FindHit } from './queries/find-entities';
export { listEntities, type ListEntitiesResult, type ListedEntity } from './queries/list-entities';
export { entityChanges, type EntityChange, type FileChange } from './queries/entity-changes';
export { entityDataOf, fieldTexts, matchesWhere, parseWhere, unknownWhereFields, type WhereCondition, type WhereParse } from './queries/filter-entities';
export { foldText } from './queries/fold-text';
export { lookupAddress, suggestAddresses, type AddressLookup } from './queries/lookup-address';
export { lookupItem, type ItemLookup } from './queries/lookup-item';
export { showEntity, type ShowOptions, type ShowResult } from './queries/show-entity';
export { switchReport, type SwitchReport, type SwitchReportGroup, type SwitchReportLine, type SwitchReportResult } from './queries/switch-report';
export { ancestorPath, subtreeLines, type TreeLine } from './queries/tree-queries';
export { matchesKind, queryKinds } from './queries/query-kinds';
export { conceptImpactIds, type ConceptScope } from './queries/concept-scope';
export { deleteReferrersOf, referrersOf, type ReferrerOptions } from './queries/referrers';
export { isVirtualNode } from './virtual-nodes';
export { ALIASES_KEY } from './collect-mentions';
export { EDGE_RELATIONS } from './index.types';
export type {
  BrokenLink,
  BrokenLinkReason,
  EdgeRelation,
  ImpactRow,
  IndexEdge,
  IndexEmbedding,
  IndexEntity,
  IndexNode,
  IndexSettings,
  MentionSettings,
  ProjectIndex,
  TreeRow,
} from './index.types';
