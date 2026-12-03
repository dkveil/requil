import { useState, type FormEvent } from 'react';
import type { CreateProjectInput } from '@core/model';
import { useProjectActions, useRegistry } from '@entities/project';
import { uniqueSlug } from '@shared/lib/slugify';

type ProjectMode = CreateProjectInput['mode'];

export type NewProjectFormValues = { name: string; id: string; mode: ProjectMode; source: string };

type UseNewProjectFormParams = { onDone: () => void };

const INITIAL_VALUES: NewProjectFormValues = { name: '', id: '', mode: 'empty', source: '' };

export const useNewProjectForm = ({ onDone }: UseNewProjectFormParams) => {
  const registry = useRegistry();
  const { createProject, openProject } = useProjectActions();
  const [values, setValues] = useState<NewProjectFormValues>(INITIAL_VALUES);
  const [isIdEdited, setIsIdEdited] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const takenIds = new Set(registry.projects.map((project) => project.id));
  const sources = values.mode === 'template' ? registry.templates : values.mode === 'copy' ? registry.projects : [];

  const setName = (name: string) =>
    setValues((current) => ({ ...current, name, id: isIdEdited ? current.id : name.trim() ? uniqueSlug(name, takenIds) : '' }));

  const setId = (id: string) => {
    setIsIdEdited(true);
    setValues((current) => ({ ...current, id }));
  };

  const setMode = (mode: ProjectMode) => setValues((current) => ({ ...current, mode, source: '' }));

  const setSource = (source: string) => setValues((current) => ({ ...current, source }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (values.mode !== 'empty' && !values.source) {
      setError('Choose a source for the new project.');
      return;
    }
    if (takenIds.has(values.id.trim())) {
      setError(`Project "${values.id.trim()}" is already in the registry.`);
      return;
    }
    setIsPending(true);
    setError(null);
    try {
      const input: CreateProjectInput = { id: values.id.trim(), name: values.name.trim(), mode: values.mode };
      const created = await createProject(values.mode === 'empty' ? input : { ...input, source: values.source });
      await openProject(created.id);
      onDone();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsPending(false);
    }
  };

  return { values, sources, isPending, error, setName, setId, setMode, setSource, handleSubmit };
};
