import { useMemo } from 'react';
import type { ViewProps } from '@core/model';
import { parseTreeViewConfig } from '@core/views/tree-view.schema';
import { TreeViewCanvas } from './tree-view-canvas';

export const TreeView = ({ view }: ViewProps) => {
  const parsed = useMemo(() => parseTreeViewConfig(view), [view]);
  if (parsed.error != null) {
    return (
      <section className="bp-shell-message" data-bp-view-error={view.id}>
        <h2>{view.name}</h2>
        <p>Invalid tree view configuration: {parsed.error}</p>
      </section>
    );
  }
  return <TreeViewCanvas viewId={view.id} config={parsed.config} />;
};
