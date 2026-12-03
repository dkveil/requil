import type { ConceptStatus } from '@core/model';

export const CONCEPT_STATUS_LABELS: Record<ConceptStatus, string> = {
  draft: 'draft',
  accepted: 'accepted',
  'in-progress': 'in progress',
  done: 'done',
};
