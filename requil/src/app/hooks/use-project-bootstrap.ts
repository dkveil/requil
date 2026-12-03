import { useEffect } from 'react';
import { PROJECT_CHANGED_EVENT } from '@core/model';
import { useProjectStore } from '@entities/project';
import { z } from '@shared/lib/zod-setup';

const PROJECT_QUERY_PARAM = 'project';

const ProjectChangedSchema = z.object({ projectId: z.string() });

const requestedProjectId = () => new URLSearchParams(window.location.search).get(PROJECT_QUERY_PARAM);

const rememberProjectInUrl = (projectId: string, isFirstProject: boolean) => {
  const url = new URL(window.location.href);
  if (url.searchParams.get(PROJECT_QUERY_PARAM) === projectId) return;
  url.searchParams.set(PROJECT_QUERY_PARAM, projectId);
  if (isFirstProject) window.history.replaceState(window.history.state, '', url);
  else window.history.pushState(null, '', url);
};

const openInitialProject = async (isCancelled: () => boolean) => {
  await useProjectStore.getState().loadRegistry();
  const { registry, openProject } = useProjectStore.getState();
  const requested = requestedProjectId();
  const target = registry.projects.find((project) => project.id === requested) ?? registry.projects[0];
  if (target && !isCancelled()) await openProject(target.id);
};

const useInitialProject = () => {
  useEffect(() => {
    let isCancelled = false;
    openInitialProject(() => isCancelled);
    return () => {
      isCancelled = true;
    };
  }, []);
};

const useProjectInUrl = () => {
  useEffect(
    () =>
      useProjectStore.subscribe((state, previous) => {
        if (state.projectId && state.projectId !== previous.projectId) rememberProjectInUrl(state.projectId, !previous.projectId);
      }),
    [],
  );
};

const useProjectFromHistory = () => {
  useEffect(() => {
    const handlePopState = () => {
      const requested = requestedProjectId();
      const { registry, projectId, openProject } = useProjectStore.getState();
      if (!requested || requested === projectId) return;
      if (registry.projects.some((project) => project.id === requested)) openProject(requested);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
};

const useProjectChangeEvents = () => {
  useEffect(() => {
    const hot = import.meta.hot;
    if (!hot) return;
    const handleChange = (data: unknown) => {
      const parsed = ProjectChangedSchema.safeParse(data);
      const { projectId, reloadProject } = useProjectStore.getState();
      if (parsed.success && parsed.data.projectId === projectId) reloadProject();
    };
    hot.on(PROJECT_CHANGED_EVENT, handleChange);
    return () => hot.off(PROJECT_CHANGED_EVENT, handleChange);
  }, []);
};

export const useProjectBootstrap = () => {
  useInitialProject();
  useProjectInUrl();
  useProjectFromHistory();
  useProjectChangeEvents();
};
