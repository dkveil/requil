import { create } from 'zustand';

export type RepoDialog = 'commit' | 'push';

type RepoDialogsStore = {
  dialog: RepoDialog | null;
  openDialog: (dialog: RepoDialog) => void;
  closeDialog: () => void;
};

export const useRepoDialogs = create<RepoDialogsStore>((set) => ({
  dialog: null,
  openDialog: (dialog) => set({ dialog }),
  closeDialog: () => set({ dialog: null }),
}));
