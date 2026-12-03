import { useState, type FormEvent } from 'react';

type UseNameFormParams = { initialName: string; onSubmit: (name: string) => Promise<unknown>; onDone: () => void };

export const useNameForm = ({ initialName, onSubmit, onDone }: UseNameFormParams) => {
  const [name, setName] = useState(initialName);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsPending(true);
    setError(null);
    try {
      await onSubmit(name);
      onDone();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
      setIsPending(false);
    }
  };

  return { name, isPending, error, setName, handleSubmit };
};
