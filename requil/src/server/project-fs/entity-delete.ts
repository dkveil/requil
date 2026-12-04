import { formatAddress, referrersOf } from '@core/index';
import { loadIndexedProject } from './agent-docs-files';

export const entityReferrers = (dir: string, kind: string, id: string): string[] => referrersOf(loadIndexedProject(dir).index, formatAddress(kind, id));

export const referencedError = (kind: string, id: string, referrers: string[]) =>
  `${formatAddress(kind, id)} is still referenced by ${referrers.join(', ')}; pass force to delete it anyway`;
