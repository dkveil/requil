import { useCallback } from 'react';
import { useBundle } from '@entities/project';
import { CommandPalette } from '@features/command-palette';
import { ShortcutsDialog, useGlobalShortcuts, useIsOverlayOpen, useShellOverlays } from '@features/shortcuts';
import { ViewHost } from '@features/views';
import { FindingsPanel } from './findings-panel';
import { LoadStatus } from './load-status';
import { ShellTabs } from './shell-tabs';

export const Workspace = () => {
  const bundle = useBundle();
  const isFindingsOpen = useIsOverlayOpen('findings');
  const { openOverlay, closeOverlay } = useShellOverlays();
  const openFindings = useCallback(() => openOverlay('findings'), [openOverlay]);
  const closeFindings = useCallback(() => closeOverlay('findings'), [closeOverlay]);
  useGlobalShortcuts();
  return (
    <>
      {bundle && <ViewHost />}
      <ShellTabs onShowFindings={openFindings} />
      <LoadStatus />
      {isFindingsOpen && <FindingsPanel onClose={closeFindings} />}
      <CommandPalette />
      <ShortcutsDialog />
    </>
  );
};
