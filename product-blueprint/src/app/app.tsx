import type { ComponentType } from 'react';
import { Workspace } from '@widgets/workspace';
import { DetailsPanel } from '@features/details';
import { SwitchesPanel } from '@features/switches';
import { useProjectBootstrap } from './hooks/use-project-bootstrap';
import { useTestBridge } from './test-bridge/use-test-bridge';

type ShellPanel = { id: string; component: ComponentType };

const SHELL_PANELS: ShellPanel[] = [
  { id: 'switches', component: SwitchesPanel },
  { id: 'details', component: DetailsPanel },
];

export const App = () => {
  useProjectBootstrap();
  useTestBridge();
  return (
    <>
      <Workspace />
      {SHELL_PANELS.map(({ id, component: Panel }) => (
        <Panel key={id} />
      ))}
    </>
  );
};
