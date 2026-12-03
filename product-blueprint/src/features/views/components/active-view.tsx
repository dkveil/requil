import type { ViewDef } from '@core/model';
import { useViewComponent } from '../hooks/use-view-component';
import { useViewContext } from '../hooks/use-view-context';

type ActiveViewProps = { view: ViewDef; epoch: number };

export const ActiveView = ({ view, epoch }: ActiveViewProps) => {
  const Component = useViewComponent(view.type);
  const context = useViewContext(view.id);
  if (!context) return null;
  return <Component key={`${view.id}:${epoch}`} view={view} context={context} />;
};
