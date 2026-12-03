import { create } from 'zustand';

export const SHELL_OVERLAYS = ['palette', 'shortcuts', 'findings', 'new-project'] as const;

export type ShellOverlay = (typeof SHELL_OVERLAYS)[number];

type ShellOverlaysStore = {
  overlay: ShellOverlay | null;
  openOverlay: (overlay: ShellOverlay) => void;
  closeOverlay: (overlay: ShellOverlay) => void;
  toggleOverlay: (overlay: ShellOverlay) => void;
};

export const useShellOverlays = create<ShellOverlaysStore>((set, get) => ({
  overlay: null,
  openOverlay: (overlay) => set({ overlay }),
  closeOverlay: (overlay) => {
    if (get().overlay === overlay) set({ overlay: null });
  },
  toggleOverlay: (overlay) => set({ overlay: get().overlay === overlay ? null : overlay }),
}));

export const useIsOverlayOpen = (overlay: ShellOverlay) => useShellOverlays((store) => store.overlay === overlay);
