import { registerViewConfigCheck } from '@core/views';
import { parseTreeViewConfig } from '@core/views/tree-view.schema';

export const registerFeatureViewChecks = () => {
  registerViewConfigCheck('tree', (view) => parseTreeViewConfig(view).error);
};
