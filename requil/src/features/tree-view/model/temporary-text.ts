import type { TemporaryMark } from '@core/concepts';

const STAGE_PLACEHOLDER = '{stage}';

type TemporaryLabels = { temporary: string; temporaryUntil: string };

export const temporaryText = (mark: TemporaryMark, labels: TemporaryLabels) => (mark.end ? labels.temporaryUntil.replace(STAGE_PLACEHOLDER, mark.end.stageName) : labels.temporary);

export const temporaryAttributes = (mark: TemporaryMark | null) => (mark ? { 'data-bp-temp': mark.isStart ? 'start' : 'inherited' } : {});
