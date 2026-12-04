import type { EvidenceLine } from '@core/concepts';

const evidenceText = ({ repo, file, commit, endpoint }: EvidenceLine) => {
  const where = [file, endpoint].filter(Boolean).join(' ');
  const head = [repo, where].filter(Boolean).join(': ');
  return commit ? `${head} @ ${commit}` : head;
};

export const builtTitle = (label: string, evidence: EvidenceLine[]) => [label, ...evidence.map(evidenceText).filter(Boolean)].join('\n');
