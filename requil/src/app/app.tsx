import type { ComponentType } from 'react';
import { Workspace } from '@widgets/workspace';
import { ScopePanel } from '@features/concepts';
import { DetailsPanel } from '@features/details';
import { PageHost } from '@features/entity-page';
import { EntityLifecycleHost } from '@features/entity-lifecycle';
import { useProjectBootstrap } from './hooks/use-project-bootstrap';
import { useTestBridge } from './test-bridge/use-test-bridge';

type ShellPanel = { id: string; component: ComponentType };

const SHELL_PANELS: ShellPanel[] = [
  { id: 'switches', component: ScopePanel },
  { id: 'details', component: DetailsPanel },
  { id: 'page', component: PageHost },
  { id: 'lifecycle', component: EntityLifecycleHost },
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
