import { useEffect, useState, type FormEvent } from 'react';
import { useProjectActions, useProjectId, useRegistry, useRepoInfo } from '@entities/project';
import { useRepoActionForm } from './use-repo-action-form';

type UseCommitDialogParams = { onClose: () => void };

const defaultMessage = (projectName: string) => `docs: update ${projectName} map`;

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useCommitDialog = ({ onClose }: UseCommitDialogParams) => {
  const info = useRepoInfo();
  const projectId = useProjectId();
  const registry = useRegistry();
  const { loadRepoStatus, commitRepo } = useProjectActions();
  const projectName = registry.projects.find((project) => project.id === projectId)?.name ?? projectId ?? '';
  const [message, setMessage] = useState(() => defaultMessage(projectName));
  const [isFresh, setIsFresh] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const form = useRepoActionForm({ run: () => commitRepo(message), onDone: onClose });

  useEffect(() => {
    loadRepoStatus()
      .then(() => setIsFresh(true))
      .catch((error: unknown) => setLoadError(messageOf(error)));
  }, [loadRepoStatus]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (isFresh) return form.handleSubmit(event);
    event.preventDefault();
  };

  return { info, message, setMessage, isFresh, isPending: form.isPending, error: form.error ?? loadError, handleSubmit };
};
