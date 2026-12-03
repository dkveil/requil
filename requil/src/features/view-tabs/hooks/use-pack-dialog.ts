import { useEffect, useState, type FormEvent } from 'react';
import type { PackEntry, PackPlan } from '@core/model';
import { useProjectActions } from '@entities/project';

type UsePackDialogParams = { onDone: () => void };

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const usePackDialog = ({ onDone }: UsePackDialogParams) => {
  const { fetchPacks, planPack, installPack } = useProjectActions();
  const [packs, setPacks] = useState<PackEntry[] | null>(null);
  const [packId, setPackId] = useState('');
  const [samples, setSamples] = useState(false);
  const [skipExisting, setSkipExisting] = useState(false);
  const [plan, setPlan] = useState<PackPlan | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    fetchPacks().then(
      (list) => {
        if (!isActive) return;
        setPacks(list);
        setPackId(list[0]?.id ?? '');
      },
      (reason: unknown) => isActive && setError(messageOf(reason)),
    );
    return () => {
      isActive = false;
    };
  }, [fetchPacks]);

  useEffect(() => {
    if (!packId) return;
    let isActive = true;
    setPlan(null);
    setError(null);
    planPack({ pack: packId, samples, skipExisting }).then(
      (next) => isActive && setPlan(next),
      (reason: unknown) => isActive && setError(messageOf(reason)),
    );
    return () => {
      isActive = false;
    };
  }, [packId, samples, skipExisting, planPack]);

  const choosePack = (id: string) => {
    setPackId(id);
    setSkipExisting(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plan?.ready) return;
    setIsPending(true);
    setError(null);
    try {
      await installPack({ pack: packId, samples, skipExisting });
      onDone();
    } catch (reason) {
      setError(messageOf(reason));
      setIsPending(false);
    }
  };

  return { packs, packId, samples, skipExisting, plan, isPending, error, choosePack, setSamples, setSkipExisting, handleSubmit };
};
