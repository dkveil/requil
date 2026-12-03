import { writeAgentDocs } from '@server/project-fs';

const INDEX_REFRESH_DELAY_MS = 400;
const LOG_CONTEXT = '[index-refresh]';

const pending = new Map<string, ReturnType<typeof setTimeout>>();
const failures = new Map<string, string>();

const refreshNow = (dir: string) => {
  pending.delete(dir);
  try {
    writeAgentDocs(dir);
    failures.delete(dir);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    failures.set(dir, message);
    console.error(`${LOG_CONTEXT} ${dir}: indeks nie został odświeżony (ponowienie przy następnej zmianie): ${message}`);
  }
};

export const indexRefreshFailure = (dir: string): string | null => failures.get(dir) ?? null;

export const scheduleIndexRefresh = (dir: string) => {
  const existing = pending.get(dir);
  if (existing) clearTimeout(existing);
  pending.set(dir, setTimeout(() => refreshNow(dir), INDEX_REFRESH_DELAY_MS));
};
