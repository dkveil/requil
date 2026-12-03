import path from 'node:path';
import { listWatchedProjects } from '@server/registry';
import { INDEX_DIR } from '@core/agent-docs';
import { FORMAT_FILE, INDEX_FILE, UI_DIR } from '@core/bundle';
import type { ApiHost } from './api-host.types';
import { scheduleIndexRefresh } from './index-refresh';
import { relativeInside } from './path-inside';
import { wasWrittenByServer } from './server-writes';

const IGNORED_TOP_LEVEL_ENTRIES = new Set([UI_DIR, INDEX_FILE, FORMAT_FILE, INDEX_DIR, 'node_modules'].map((entry) => entry.toLowerCase()));

const isContentChange = (relative: string) => {
  const [top = ''] = relative.split(path.sep);
  return !top.startsWith('.') && !IGNORED_TOP_LEVEL_ENTRIES.has(top.toLowerCase());
};

const touchesDir = (dir: string, file: string) => {
  const relative = relativeInside(dir, file);
  return relative != null && isContentChange(relative);
};

export const projectsForChangedFiles = (host: ApiHost, files: string[]) => {
  const projects = listWatchedProjects(host.registryPath);
  const changed = new Set<string>();
  for (const file of files) {
    if (wasWrittenByServer(file)) continue;
    for (const project of projects) {
      if (!project.dirs.some((dir) => touchesDir(dir, file))) continue;
      changed.add(project.id);
      const [ownDir] = project.dirs;
      if (ownDir) scheduleIndexRefresh(ownDir);
    }
  }
  return [...changed];
};
