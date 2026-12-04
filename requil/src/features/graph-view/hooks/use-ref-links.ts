import { useCallback, useState } from 'react';
import type { EntityData, EntityPatch } from '@core/model';
import { useProjectActions } from '@entities/project';
import { nodeKey, type RefOverrides } from '../model/ref-edges';

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

const without = (overrides: RefOverrides, key: string) => Object.fromEntries(Object.entries(overrides).filter(([name]) => name !== key));

export type RefWrite = { kind: string; id: string; title: string; patch: EntityPatch; override: EntityData };

export const useRefLinks = () => {
  const { patchEntity } = useProjectActions();
  const [overrides, setOverrides] = useState<RefOverrides>({});
  const [notice, setNotice] = useState<string | null>(null);

  const write = useCallback(
    async ({ kind, id, title, patch, override }: RefWrite) => {
      const key = nodeKey(kind, id);
      setNotice(null);
      setOverrides((current) => ({ ...current, [key]: { ...current[key], ...override } }));
      try {
        await patchEntity(kind, id, patch);
      } catch (failure) {
        setNotice(`Could not change “${title}”: ${errorMessage(failure)}`);
      } finally {
        setOverrides((current) => without(current, key));
      }
    },
    [patchEntity],
  );

  const dismiss = useCallback(() => setNotice(null), []);

  return { overrides, notice, setNotice, dismiss, write };
};
