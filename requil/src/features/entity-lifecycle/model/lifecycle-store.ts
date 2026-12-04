import { create } from 'zustand';
import type { EntityData } from '@core/model';

export type CreateOpenAs = 'select' | 'page';

export type CreateRequest = { kind: string; preset: EntityData; viewId: string | null; openAs: CreateOpenAs; stateKey?: string; onCreated?: (id: string) => void };

export type DeleteRequest = { kind: string; id: string };

type LifecycleStore = {
  create: CreateRequest | null;
  remove: DeleteRequest | null;
  requestCreate: (request: CreateRequest) => void;
  requestDelete: (request: DeleteRequest) => void;
  closeCreate: () => void;
  closeDelete: () => void;
};

export const useLifecycleStore = create<LifecycleStore>((set) => ({
  create: null,
  remove: null,
  requestCreate: (request) => set({ create: request, remove: null }),
  requestDelete: (request) => set({ remove: request, create: null }),
  closeCreate: () => set({ create: null }),
  closeDelete: () => set({ remove: null }),
}));

export const requestEntityCreate = (request: CreateRequest) => useLifecycleStore.getState().requestCreate(request);

export const requestEntityDelete = (request: DeleteRequest) => useLifecycleStore.getState().requestDelete(request);
