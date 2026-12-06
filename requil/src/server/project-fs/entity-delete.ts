import { deleteReferrersOf, formatAddress } from '@core/index';
import { loadIndexedProject } from './agent-docs-files';

export const entityReferrers = (dir: string, kind: string, id: string): string[] => deleteReferrersOf(loadIndexedProject(dir).index, kind, id);

export const referencedError = (kind: string, id: string, referrers: string[]) =>
  `${formatAddress(kind, id)} is still referenced by ${referrers.join(', ')}; pass force to delete it anyway`;
