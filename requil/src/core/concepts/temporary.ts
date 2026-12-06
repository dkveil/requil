import { isRecord } from '@core/data';
import type { Bundle } from '@core/model';
import { conceptStages } from './concept-stages';

export const TEMPORARY_KEY = 'temporary';

export type TemporaryValue = true | string;

export type TemporaryEnd = { conceptId: string; conceptName: string; stageId: string; stageName: string; stageIndex: number };

export type TemporaryMark = { value: TemporaryValue; end: TemporaryEnd | null; isStart: boolean };

export type TemporaryResolver = (chain: unknown[]) => TemporaryMark | null;

const ADDRESS_SEPARATOR = '/';

export const ownTemporary = (data: unknown): TemporaryValue | null => {
  const value = isRecord(data) ? data[TEMPORARY_KEY] : null;
  if (value === true) return true;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

export const temporaryEndOf = (bundle: Bundle, value: TemporaryValue): TemporaryEnd | null => {
  if (value === true) return null;
  const [conceptId = '', stageId = '', ...rest] = value.split(ADDRESS_SEPARATOR);
  const concept = bundle.concepts.find((candidate) => candidate.id === conceptId);
  if (!concept || rest.length) return null;
  const stages = conceptStages(concept);
  const stageIndex = stages.findIndex((stage) => stage.id === stageId);
  const stage = stages[stageIndex];
  return stage ? { conceptId: concept.id, conceptName: concept.name, stageId: stage.id, stageName: stage.name, stageIndex } : null;
};

export const createTemporaryResolver = (bundle: Bundle): TemporaryResolver => (chain) => {
  for (const [index, data] of chain.entries()) {
    const value = ownTemporary(data);
    if (value != null) return { value, end: temporaryEndOf(bundle, value), isStart: index === 0 };
  }
  return null;
};
