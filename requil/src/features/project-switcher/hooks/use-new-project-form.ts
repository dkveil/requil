import { useState, type FormEvent } from 'react';
import type { CreateFromRepositoryInput, CreateProjectInput } from '@core/model';
import { reportSaveError, useProjectActions, useRegistry } from '@entities/project';
import { uniqueSlug } from '@shared/lib/slugify';

type ProjectMode = CreateProjectInput['mode'] | CreateFromRepositoryInput['mode'];

export type NewProjectFormValues = { name: string; id: string; mode: ProjectMode; source: string; url: string };

type UseNewProjectFormParams = { onDone: () => void };

const INITIAL_VALUES: NewProjectFormValues = { name: '', id: '', mode: 'empty', source: '', url: '' };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useNewProjectForm = ({ onDone }: UseNewProjectFormParams) => {
  const registry = useRegistry();
  const { createProject, createFromRepository, openProject } = useProjectActions();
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

  const setUrl = (url: string) => setValues((current) => ({ ...current, url }));

  const validationError = () => {
    if (values.mode === 'repository') return values.url.trim() ? null : 'Enter the repository URL.';
    if (values.mode !== 'empty' && !values.source) return 'Choose a source for the new project.';
    if (takenIds.has(values.id.trim())) return `Project "${values.id.trim()}" is already in the registry.`;
    return null;
  };

  const createFromInput = async () => {
    if (values.mode === 'repository') {
      const created = await createFromRepository(values.url.trim());
      return { id: created.projects[0]?.id ?? null, errors: created.errors };
    }
    const input: CreateProjectInput = { id: values.id.trim(), name: values.name.trim(), mode: values.mode };
    const created = await createProject(values.mode === 'empty' ? input : { ...input, source: values.source });
    return { id: created.id, errors: [] };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const invalid = validationError();
    if (invalid) {
      setError(invalid);
      return;
    }
    setIsPending(true);
    setError(null);
    try {
      const { id, errors } = await createFromInput();
      if (id) await openProject(id);
      onDone();
      if (errors.length) reportSaveError(new Error(`Not registered: ${errors.join('; ')}`));
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setIsPending(false);
    }
  };

  return { values, sources, isPending, error, setName, setId, setMode, setSource, setUrl, handleSubmit };
};
