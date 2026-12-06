import { useMemo, useState, type FormEvent } from 'react';
import { VIRTUAL_KIND_LABELS } from '@core/data';
import { childListHolders } from '@core/data';
import { deleteReferrersOf, formatAddress, parseAddress } from '@core/index';
import { useBundle, useDetails, usePage, useProjectActions, useProjectIndex } from '@entities/project';
import { addressTitle } from '@features/details';
import { useLifecycleStore, type DeleteRequest } from '../model/lifecycle-store';

export type Referrer = { address: string; kindName: string; title: string };

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

export const useDeleteEntityDialog = ({ kind, id }: DeleteRequest) => {
  const bundle = useBundle();
  const index = useProjectIndex();
  const page = usePage();
  const details = useDetails();
  const { deleteEntity, openPage, openDetails } = useProjectActions();
  const close = useLifecycleStore((store) => store.closeDelete);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const address = formatAddress(kind, id);

  const referrers = useMemo((): Referrer[] => {
    if (!index) return [];
    return deleteReferrersOf(index, kind, id).map((from) => {
      const fromKind = parseAddress(from).kind ?? '';
      return { address: from, kindName: index.bundle.kinds[fromKind]?.name ?? VIRTUAL_KIND_LABELS[fromKind]?.name ?? fromKind, title: addressTitle(index.bundle, index, from) };
    });
  }, [index, kind, id]);

  const listedIn = useMemo(
    () => (index ? childListHolders(index.bundle, kind, id).map((holder) => addressTitle(index.bundle, index, formatAddress(holder.kind, holder.id))) : []),
    [index, kind, id],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsPending(true);
    setError(null);
    try {
      await deleteEntity(kind, id, { force: referrers.length > 0 });
      if (page?.kind === kind && page.id === id) openPage(null);
      if (details && 'kind' in details && details.kind === kind && details.id === id) openDetails(null);
      close();
    } catch (error) {
      setError(errorMessage(error));
      setIsPending(false);
    }
  };

  return {
    title: index ? addressTitle(index.bundle, index, address) : id,
    kindName: bundle?.kinds[kind]?.name ?? kind,
    file: `entities/${kind}/${id}.md`,
    referrers,
    listedIn,
    isPending,
    error,
    close,
    handleSubmit,
  };
};
