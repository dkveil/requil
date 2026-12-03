import { useState, type FormEvent } from 'react';

type UseRepoActionFormParams = { run: () => Promise<unknown>; onDone: () => void };

export const useRepoActionForm = ({ run, onDone }: UseRepoActionFormParams) => {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPending) return;
    setIsPending(true);
    setError(null);
    try {
      await run();
      onDone();
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsPending(false);
    }
  };

  return { isPending, error, handleSubmit };
};
