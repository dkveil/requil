import type { Bundle, TrackedRepo } from '@core/model';

export type ChangedFile = { status: string; path: string };

export type RangeStart = 'mapped' | 'since' | 'recent';

export type RepoChanges = {
  start: RangeStart;
  from: string | null;
  tip: string | null;
  tipRef: string | null;
  commits: string[];
  commitsTotal: number;
  files: ChangedFile[];
  filesTotal: number;
  problems: string[];
};

export type RepoPathSource = 'local-file' | 'project';

export type RepoBriefEntry = {
  repo: TrackedRepo;
  branch: string;
  path: string | null;
  pathSource: RepoPathSource | null;
  available: boolean;
  changes: RepoChanges | null;
};

export type MappingCommands = { mapBrief: string; check: string; entitySet: string; projectFile: string };

export type MapBriefInput = { bundle: Bundle; repos: RepoBriefEntry[]; selected: string[]; commands: MappingCommands };

export type SyncHookFormat = 'skill' | 'agents';

export type SyncHookInput = {
  format: SyncHookFormat;
  bundle: Bundle;
  repo: TrackedRepo;
  branch: string;
  projectPath: string | null;
  toolPath: string | null;
};
