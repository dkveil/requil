import type { ViewComponent } from '@core/model';

const viewTypes = new Map<string, ViewComponent>();

export const registerViewType = (type: string, component: ViewComponent) => {
  viewTypes.set(type, component);
};

export const getRegisteredViewType = (type: string): ViewComponent | null => viewTypes.get(type) ?? null;
