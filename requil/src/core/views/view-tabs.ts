import type { ViewDef } from '@core/model';

export type ViewTab = { kind: 'view'; view: ViewDef } | { kind: 'group'; name: string; views: ViewDef[] };

export const tabGroupOf = (view: ViewDef): string | null => {
  const group = typeof view.tabGroup === 'string' ? view.tabGroup.trim() : '';
  return group || null;
};

export const buildViewTabs = (views: ViewDef[]): ViewTab[] => {
  const tabs: ViewTab[] = [];
  const groups = new Map<string, ViewDef[]>();
  for (const view of views) {
    const group = tabGroupOf(view);
    if (!group) {
      tabs.push({ kind: 'view', view });
      continue;
    }
    const members = groups.get(group);
    if (members) {
      members.push(view);
      continue;
    }
    const created = [view];
    groups.set(group, created);
    tabs.push({ kind: 'group', name: group, views: created });
  }
  return tabs;
};

export const viewsInTabOrder = (views: ViewDef[]): ViewDef[] => buildViewTabs(views).flatMap((tab) => (tab.kind === 'view' ? [tab.view] : tab.views));

export const tabGroupNames = (views: ViewDef[]): string[] => buildViewTabs(views).flatMap((tab) => (tab.kind === 'group' ? [tab.name] : []));
