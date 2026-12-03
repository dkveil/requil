import { useProjectError, useProjectStatus, useProjectStore } from '@entities/project';

export const LoadStatus = () => {
  const status = useProjectStatus();
  const error = useProjectError();
  const registryError = useProjectStore((state) => state.registryError);
  const saveError = useProjectStore((state) => state.saveError);
  const message = registryError ?? error ?? saveError;
  if (status === 'loading') return <p className="bp-load-status">Loading project…</p>;
  if (!message) return null;
  return (
    <p className="bp-load-status bp-load-error" role="alert">
      {message}
    </p>
  );
};
