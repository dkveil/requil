import { useEffect, useRef } from 'react';
import { useBundle, useProjectActions, useProjectId, useRepoInfo } from '@entities/project';

export const REPO_CHECK_INTERVAL_MS = 5 * 60 * 1000;
export const REPO_FOCUS_CHECK_GAP_MS = 60 * 1000;

type LastCheck = { projectId: string; at: number };

const ignore = () => null;

export const useRepoMonitor = () => {
  const projectId = useProjectId();
  const bundle = useBundle();
  const isRepo = useRepoInfo() != null;
  const { loadRepoStatus, checkRepo } = useProjectActions();
  const lastCheckRef = useRef<LastCheck | null>(null);

  useEffect(() => {
    if (projectId && bundle) loadRepoStatus().catch(ignore);
  }, [projectId, bundle, loadRepoStatus]);

  useEffect(() => {
    if (!projectId || !isRepo) return;
    const check = () => {
      lastCheckRef.current = { projectId, at: Date.now() };
      checkRepo().catch(ignore);
    };
    const checkIfStale = () => {
      const last = lastCheckRef.current;
      if (!last || last.projectId !== projectId || Date.now() - last.at >= REPO_FOCUS_CHECK_GAP_MS) check();
    };
    checkIfStale();
    const timer = window.setInterval(check, REPO_CHECK_INTERVAL_MS);
    window.addEventListener('focus', checkIfStale);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkIfStale);
    };
  }, [projectId, isRepo, checkRepo]);
};
